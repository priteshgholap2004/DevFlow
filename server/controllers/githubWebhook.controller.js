import Activity from "../models/Activity.js";
import GitHubRepository from "../models/GitHubRepository.js";
import Project from "../models/Project.js";
import Workspace from "../models/Workspace.js";
import { githubDigest, githubId, validGitHubSignature } from "../utils/githubProvider.js";
import { httpError } from "../utils/httpError.js";
import { consistentWrite, lockScope } from "../utils/writeConsistency.js";
import { requireGitHub } from "./githubConnection.controller.js";

const descriptions = {
    push: "New GitHub push activity.",
    pull_request: "A GitHub pull request changed.",
    issues: "A GitHub issue changed.",
};

export const githubWebhook = async (req, res) => {
    const config = requireGitHub(req);
    if (!validGitHubSignature(config.webhookSecret, req.body, req.get("X-Hub-Signature-256"))) throw httpError(403, "Invalid GitHub signature.");
    const delivery = req.get("X-GitHub-Delivery");
    if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(delivery ?? "")) throw httpError(400, "Invalid GitHub delivery ID.");
    const event = req.get("X-GitHub-Event");
    if (!Object.hasOwn(descriptions, event)) return res.sendStatus(204);
    let payload;
    try { payload = JSON.parse(req.body.toString("utf8")); }
    catch { throw httpError(400, "Invalid GitHub event payload."); }
    const installationId = payload?.installation?.id;
    const repositoryId = payload?.repository?.id;
    if (!githubId(installationId) || !githubId(repositoryId)) return res.sendStatus(204);
    if (event === "push" && typeof payload.ref !== "string") return res.sendStatus(204);
    if (event === "issues" && !githubId(payload.issue?.number)) return res.sendStatus(204);
    if (event === "pull_request" && !githubId(payload.pull_request?.number)) return res.sendStatus(204);
    const digest = githubDigest(req.body);
    const links = await GitHubRepository.find({ installationId, repositoryId }).select("project");
    for (const link of links) {
        try {
            await consistentWrite(async () => {
                const project = await Project.findById(link.project);
                if (!project || project.archivedAt) return;
                const workspace = project.workspace ? await Workspace.findById(project.workspace) : null;
                if (project.workspace && (!workspace || workspace.archivedAt)) return;
                await lockScope({ workspace, project });
                if (!await GitHubRepository.findById(link._id)) return;
                const scope = { projectRef: project._id };
                if (await Activity.findOne({ ...scope, $or: [{ githubDelivery: delivery.toLowerCase() }, { githubDigest: digest }] })) return;
                await Activity.create({ ...scope, user: project.owner, workspace: project.workspace || null, entityType: "github",
                    action: "received", message: descriptions[event], githubDelivery: delivery.toLowerCase(), githubDigest: digest });
            });
        } catch (error) {
            if (error.code !== 11000) throw error;
        }
    }
    res.sendStatus(204);
};
