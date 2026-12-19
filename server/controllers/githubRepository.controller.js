import GitHubRepository from "../models/GitHubRepository.js";
import Task from "../models/Task.js";
import { validateDueDate } from "../utils/dates.js";
import { requireDeveloperProject, writeDeveloperProject } from "../utils/developerProject.js";
import { githubId } from "../utils/githubProvider.js";
import { githubBase, githubPageSize, parseGitHubId, parseGitHubPage, readRepositoryPage,
    repositoryDetails, resolveLinkedRepository, validRepository } from "../utils/githubRepositoryAccess.js";
import { httpError } from "../utils/httpError.js";
import { requireManager, sameId } from "../utils/workspaceAccess.js";
import { recordActivity } from "../utils/recordActivity.js";
import { requireGitHubToken } from "./githubConnection.controller.js";
import { createTaskInProject } from "./task.controller.js";

export const githubInstallations = async (req, res) => {
    const token = await requireGitHubToken(req);
    const page = parseGitHubPage(req.query.page);
    const result = await req.app.locals.gitHubProvider.get("/user/installations", token, { page, per_page: githubPageSize });
    const data = (result.installations ?? []).filter(({ id, suspended_at }) => githubId(id) && !suspended_at)
        .map(({ id, account }) => ({ id, name: String(account?.login ?? "Installation").slice(0, 100) }));
    res.json({ success: true, data, hasMore: page < 20 && result.total_count > page * githubPageSize });
};

export const githubRepositories = async (req, res) => {
    const token = await requireGitHubToken(req);
    const installation = parseGitHubId(req.params.installation, "installation");
    const page = parseGitHubPage(req.query.page);
    const result = await readRepositoryPage(req.app.locals.gitHubProvider, token, installation, page);
    res.json({ success: true, data: (result.repositories ?? []).filter(validRepository).map(repositoryDetails),
        hasMore: page < 20 && result.total_count > page * githubPageSize });
};

export const projectGitHubStatus = async (req, res) => {
    const { project, workspace, role } = await requireDeveloperProject(req);
    const link = await GitHubRepository.findOne({ project: project._id }).select("_id");
    res.json({ success: true, data: {
        enabled: Boolean(req.app.locals.gitHub), linked: Boolean(link),
        canManage: !project.archivedAt && !workspace?.archivedAt && role !== "Member",
    } });
};

function linkEvent(user, project, action) {
    return recordActivity({ user, workspace: project.workspace, projectRef: project._id, entityType: "github",
        action, message: action === "linked" ? "Linked a GitHub repository." : "Unlinked the GitHub repository." });
}

export const linkGitHubRepository = async (req, res) => {
    const { role } = await requireDeveloperProject(req);
    requireManager(role);
    const { installationId, repositoryId, page = 1, confirm } = req.body ?? {};
    if (!githubId(installationId) || !githubId(repositoryId) || !Number.isInteger(page) || page < 1 || page > 20 || confirm !== true) {
        throw httpError(400, "Select a repository and confirm the project link.");
    }
    const token = await requireGitHubToken(req);
    const provider = req.app.locals.gitHubProvider;
    const result = await readRepositoryPage(provider, token, installationId, page);
    const repo = result.repositories?.find(({ id }) => id === repositoryId);
    if (!validRepository(repo)) throw httpError(403, "Choose a repository available to your GitHub account and the app.");
    const created = await writeDeveloperProject(req, async ({ project, role: currentRole }) => {
        requireManager(currentRole);
        if (await GitHubRepository.findOne({ project: project._id })) throw httpError(409, "Unlink the current repository first.");
        await GitHubRepository.create({ project: project._id, installationId, repositoryId, repositoryPage: page });
        await linkEvent(req.user._id, project, "linked");
        return repositoryDetails(repo);
    });
    res.status(201).json({ success: true, data: created });
};

export const unlinkGitHubRepository = async (req, res) => {
    await writeDeveloperProject(req, async ({ project, role }) => {
        requireManager(role);
        if (await GitHubRepository.findOneAndDelete({ project: project._id })) await linkEvent(req.user._id, project, "unlinked");
    });
    res.json({ success: true });
};

export async function requireLinkedRepository(req, projectId) {
    const token = await requireGitHubToken(req);
    const link = await GitHubRepository.findOne({ project: projectId });
    if (!link) throw httpError(404, "This project has no linked repository.");
    const provider = req.app.locals.gitHubProvider;
    const repo = await resolveLinkedRepository(provider, token, link);
    return { repo, provider, token, link };
}

function toGitHubItem(item, view, repo) {
    const base = githubBase(repo);
    if (view === "branches" && typeof item.name === "string") {
        return { id: item.name, title: item.name.slice(0, 240), url: `${base}/tree/${encodeURIComponent(item.name)}` };
    }
    if (view === "commits" && typeof item.sha === "string" && /^[a-f\d]{7,64}$/i.test(item.sha)) {
        return { id: item.sha, title: String(item.commit?.message ?? "").split("\n")[0].slice(0, 240),
            detail: item.sha.slice(0, 7), url: `${base}/commit/${item.sha}` };
    }
    if (!["issues", "pulls"].includes(view) || !githubId(item.number) || (view === "issues" && item.pull_request)) return null;
    return { id: item.number, title: String(item.title ?? "").slice(0, 240), detail: item.state === "closed" ? "Closed" : "Open",
        url: `${base}/${view === "pulls" ? "pull" : "issues"}/${item.number}` };
}

export const projectGitHubItems = async (req, res) => {
    const { project } = await requireDeveloperProject(req);
    const { view = "commits" } = req.query;
    const page = parseGitHubPage(req.query.page);
    if (!["commits", "branches", "pulls", "issues"].includes(view)) throw httpError(400, "Invalid GitHub view.");
    const { provider, token, repo } = await requireLinkedRepository(req, project._id);
    const results = await provider.get(`/repos/${repo.full_name}/${view}`, token, {
        page, per_page: 25, ...(["issues", "pulls"].includes(view) ? { state: "all" } : {}),
    });
    if (!Array.isArray(results)) throw httpError(502, "GitHub returned an invalid repository list.");
    res.json({ success: true, data: results.map((item) => toGitHubItem(item, view, repo)).filter(Boolean),
        repository: repositoryDetails(repo), hasMore: page < 20 && results.length === 25 });
};

export const importGitHubIssue = async (req, res) => {
    const { project, role } = await requireDeveloperProject(req);
    requireManager(role);
    const { number, dueDate, confirm } = req.body ?? {};
    if (!githubId(number) || confirm !== true) throw httpError(400, "Select an issue and confirm importing its title into the project.");
    if (typeof dueDate !== "string" || dueDate.length !== 10) throw httpError(400, "Choose a due date.");
    validateDueDate(dueDate);
    const { provider, token, repo, link } = await requireLinkedRepository(req, project._id);
    if (repo.private && !repo.permissions?.admin && !repo.permissions?.maintain) {
        throw httpError(403, "Importing a private issue requires GitHub repository admin or maintain permission.");
    }
    const issue = await provider.get(`/repos/${repo.full_name}/issues/${number}`, token);
    if (issue.pull_request || issue.number !== number || !issue.title?.trim()) throw httpError(400, "Choose a GitHub issue.");
    const githubSource = `${repo.id}:${number}`;
    const { task, created } = await writeDeveloperProject(req, async (access) => {
        requireManager(access.role);
        const current = await GitHubRepository.findOne({ project: project._id });
        if (!current || !sameId(current._id, link._id)) throw httpError(409, "The linked repository changed.");
        const existing = await Task.findOne({ project: project._id, githubSource }).select("_id title");
        if (existing) return { task: existing, created: false };
        const task = await createTaskInProject(access, req.user._id, {
            title: issue.title.trim().slice(0, 240), dueDate, kind: "bug", status: issue.state === "closed" ? "Done" : "Todo",
            githubSource, githubReference: { repositoryId: repo.id, kind: "issue", number },
        });
        return { task, created: true };
    });
    res.status(created ? 201 : 200).json({ success: true, data: { _id: task._id, title: task.title }, created });
};
