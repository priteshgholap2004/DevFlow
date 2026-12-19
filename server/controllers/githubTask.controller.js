import Task from "../models/Task.js";
import GitHubRepository from "../models/GitHubRepository.js";
import { githubId } from "../utils/githubProvider.js";
import { githubBase } from "../utils/githubRepositoryAccess.js";
import { httpError } from "../utils/httpError.js";
import { historyWith } from "../utils/taskStructure.js";
import { sameId } from "../utils/workspaceAccess.js";
import { consistentWrite, lockScope } from "../utils/writeConsistency.js";
import { requireLinkedRepository } from "./githubRepository.controller.js";
import { canEditTask, requireTask, requireTaskEdit, taskEvent } from "./task.controller.js";

const referenceUrl = (repo, kind, number) => `${githubBase(repo)}/${kind === "pull" ? "pull" : "issues"}/${number}`;

export const getTaskGitHub = async (req, res) => {
    const { task, access } = await requireTask(req.params.id, req.user._id);
    const linked = Boolean(await GitHubRepository.findOne({ project: task.project }).select("_id"));
    const enabled = Boolean(req.app.locals.gitHub);
    const writable = !access.project.archivedAt && !access.workspace?.archivedAt;
    const canEdit = writable && canEditTask(task, access, req.user._id);
    const data = { enabled, linked, canEdit, reference: null, available: false };
    if (enabled && linked) {
        try {
            const { repo } = await requireLinkedRepository(req, task.project);
            const current = await Task.findOne({ _id: task._id, project: task.project }).select("+githubReference");
            const ref = current?.githubReference;
            data.available = true;
            if (ref?.repositoryId === repo.id) data.reference = { kind: ref.kind, number: ref.number, url: referenceUrl(repo, ref.kind, ref.number) };
        } catch (error) {
            if (![403, 404, 409].includes(error.status)) throw error;
        }
    }
    res.json({ success: true, data });
};

export const setTaskGitHub = async (req, res) => {
    const { task, access } = await requireTask(req.params.id, req.user._id);
    requireTaskEdit(task, access, req.user._id);
    const { kind, number } = req.body ?? {};
    let association = null;
    let expectedLink;
    if (kind !== null) {
        if (!["issue", "pull"].includes(kind) || !githubId(number)) throw httpError(400, "Choose a GitHub issue or pull request number.");
        const { repo, link, provider, token } = await requireLinkedRepository(req, task.project);
        const item = await provider.get(`/repos/${repo.full_name}/${kind === "pull" ? "pulls" : "issues"}/${number}`, token);
        if (item.number !== number || (kind === "issue" && item.pull_request)) throw httpError(400, "Choose a matching GitHub item.");
        association = { repositoryId: repo.id, kind, number };
        expectedLink = link;
    }
    await consistentWrite(async () => {
        const current = await requireTask(req.params.id, req.user._id);
        requireTaskEdit(current.task, current.access, req.user._id);
        await lockScope(current.access);
        if (!sameId(current.task.project, task.project)) throw httpError(409, "The task moved to another project.");
        if (expectedLink) {
            const latest = await GitHubRepository.findOne({ project: task.project });
            if (!latest || !sameId(latest._id, expectedLink._id)) throw httpError(409, "The linked repository changed.");
        }
        await Task.findOneAndUpdate({ _id: task._id }, {
            githubReference: association, history: historyWith(current.task, req.user._id, "updated", association ? "Linked GitHub work" : "Removed GitHub reference"),
        });
        await taskEvent(req.user._id, current.access, current.task, "updated");
    });
    res.json({ success: true });
};
