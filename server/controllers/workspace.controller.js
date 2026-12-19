import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Notification from "../models/Notification.js";
import Invitation from "../models/Invitation.js";
import User from "../models/User.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import Workspace from "../models/Workspace.js";
import { recordNotification } from "../utils/notifications.js";
import { recordActivity } from "../utils/recordActivity.js";
import { httpError, validateFields } from "../utils/httpError.js";
import { buildProjectScopeFilter, getAccessibleWorkspaces, sameId, verifyWorkspaceAccess, requireManager, workspaceRole } from "../utils/workspaceAccess.js";
import { canCascade, consistentWrite, lockActiveAccount, lockScope } from "../utils/writeConsistency.js";

function populateWorkspace(query) {
    return query.populate("owner", "name email avatar").populate("members.user", "name email avatar");
}

export function createDefaultWorkspace(owner) {
    return Workspace.create({
        name: "Personal Workspace",
        description: "Private projects and tasks.",
        kind: "personal",
        owner, members: [{ user: owner, role: "Owner" }],
    });
}

export const getWorkspaces = async (req, res) => {
    const owner = req.user._id;
    let data = await populateWorkspace(getAccessibleWorkspaces(owner));
    if (!data.length) {
        data = await consistentWrite(async () => {
            await lockActiveAccount(owner);
            const list = await populateWorkspace(getAccessibleWorkspaces(owner));
            if (list.length) return list;
            const workspace = await createDefaultWorkspace(owner);
            return [await populateWorkspace(Workspace.findById(workspace._id))];
        });
    }
    res.json({ success: true, count: data.length, data });
};

function workspaceFields(body, creating = false) {
    validateFields(body, { name: 160, description: 5000 });
    if ((creating || body.name !== undefined) && !body.name?.trim()) throw httpError(400, "Workspace name is required.");
    return {
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.description !== undefined ? { description: body.description.trim() } : {}),
    };
}

export const createWorkspace = async (req, res) => {
    const fields = workspaceFields(req.body, true);
    const owner = req.user._id;
    const kind = req.body.kind ?? "team";
    if (!["team", "personal"].includes(kind)) throw httpError(400, "Choose a personal or team workspace.");
    const workspace = await consistentWrite(async () => {
        await lockActiveAccount(owner);
        const created = await Workspace.create({ ...fields, kind, owner, members: [{ user: owner, role: "Owner" }] });
        await recordActivity({
            user: owner, workspace: created._id, action: "created", entityType: "workspace",
            entityId: created._id, entityName: created.name, message: `Created workspace "${created.name}"`,
        });
        return created;
    });
    const data = await populateWorkspace(Workspace.findById(workspace._id));
    res.status(201).json({ success: true, message: "Workspace created successfully", data });
};

function workspaceChange(change, message, options) {
    return async (req, res) => {
        const id = await consistentWrite(async () => {
            const workspace = await verifyWorkspaceAccess(req.params.id, req.user._id);
            await lockScope({ workspace }, options);
            await change(workspace, req);
            return workspace._id;
        });
        const stillMember = await Workspace.findById(id);
        const data = stillMember && workspaceRole(stillMember, req.user._id)
            ? await populateWorkspace(Workspace.findById(id))
            : null;
        res.json({ success: true, message, data });
    };
}

export const updateWorkspace = workspaceChange(async (workspace, req) => {
    requireManager(workspaceRole(workspace, req.user._id));
    const fields = workspaceFields(req.body);
    if (Object.keys(fields).length) await Workspace.findOneAndUpdate({ _id: workspace._id }, fields);
}, "Workspace updated successfully");

function memberIndex(workspace, userId) {
    if (!mongoose.isObjectIdOrHexString(userId)) throw httpError(400, "Invalid user ID.");
    if (sameId(workspace.owner, userId)) throw httpError(400, "Cannot change workspace ownership.");
    const index = workspace.members.findIndex((member) => sameId(member.user, userId));
    if (index < 0) throw httpError(404, "Member not found.");
    return index;
}

export const updateMemberRole = workspaceChange(async (workspace, req) => {
    if (workspaceRole(workspace, req.user._id) !== "Owner") throw httpError(403, "Only the workspace owner can change roles.");
    validateFields(req.body, { role: 10 });
    if (!["Admin", "Member"].includes(req.body.role)) throw httpError(400, "Role must be Admin or Member.");
    const index = memberIndex(workspace, req.params.userId);
    const members = workspace.members.map((member, position) => position === index
        ? { user: member.user, joinedAt: member.joinedAt, role: req.body.role }
        : member);
    await Workspace.findOneAndUpdate({ _id: workspace._id }, { members }, { runValidators: true });
}, "Member role updated.");

export const removeMember = workspaceChange(async (workspace, req) => {
    const { userId } = req.params;
    if (!sameId(req.user._id, userId)) requireManager(workspaceRole(workspace, req.user._id));
    const index = memberIndex(workspace, userId);
    const projects = await Project.find({ workspace: workspace._id }).select("_id");
    const assignments = { project: { $in: projects.map((project) => project._id) }, assignee: userId };
    const projectMemberships = { workspace: workspace._id, projectMembers: userId };
    if (!canCascade() && (await Task.countDocuments(assignments) || await Project.countDocuments(projectMemberships))) {
        throw httpError(409, "Remove the member’s project access and task assignments first, or use a MongoDB replica set.");
    }
    await Task.updateMany(assignments, { $set: { assignee: null } });
    await Project.updateMany(projectMemberships, { $pull: { projectMembers: userId } });
    const members = workspace.members.filter((_, position) => position !== index);
    await Workspace.findOneAndUpdate({ _id: workspace._id }, { members }, { runValidators: true });
    await recordActivity({
        user: req.user._id, workspace: workspace._id, action: "removed", entityType: "member",
        entityId: userId, message: `Removed a member from "${workspace.name}"`,
    });
}, "Member removed from workspace.");

function requireOwner(workspace, userId) {
    if (!sameId(workspace.owner, userId)) throw httpError(403, "Only the workspace owner can perform this action.");
}

async function confirmWorkspaceOwner(workspace, req) {
    requireOwner(workspace, req.user._id);
    validateFields(req.body, { currentPassword: 1000, confirmation: 160 });
    if (req.body.confirmation !== workspace.name) throw httpError(400, "Type the workspace name exactly to confirm.");
    await lockActiveAccount(req.user._id);
    const user = await User.findById(req.user._id);
    if (!req.body.currentPassword || !await bcrypt.compare(req.body.currentPassword, user.password)) {
        throw httpError(400, "Current password is incorrect.");
    }
}

export const setWorkspaceArchive = workspaceChange(async (workspace, req) => {
    requireOwner(workspace, req.user._id);
    if (typeof req.body?.archived !== "boolean") throw httpError(400, "Choose archive or restore.");
    if (Boolean(workspace.archivedAt) === req.body.archived) return;
    await Workspace.findOneAndUpdate({ _id: workspace._id }, { archivedAt: req.body.archived ? new Date() : null });
    await recordActivity({
        user: req.user._id, workspace: workspace._id, action: req.body.archived ? "archived" : "restored",
        entityType: "workspace", entityId: workspace._id,
        message: `Workspace "${workspace.name}" was ${req.body.archived ? "archived" : "restored"}.`,
    });
}, "Workspace archive state updated.", { allowArchived: true });

export const transferWorkspace = workspaceChange(async (workspace, req) => {
    await confirmWorkspaceOwner(workspace, req);
    if (workspace.kind === "personal") throw httpError(409, "Personal workspaces cannot be transferred.");
    const { userId } = req.body;
    if (!mongoose.isObjectIdOrHexString(userId)) throw httpError(400, "Choose a current workspace member.");
    const index = memberIndex(workspace, userId);
    await lockActiveAccount(userId);
    const members = workspace.members.map((member, position) => ({
        user: member.user, joinedAt: member.joinedAt,
        role: position === index ? "Owner" : sameId(member.user, workspace.owner) ? "Admin" : member.role === "Owner" ? "Admin" : member.role,
    }));
    if (!members.some(({ user }) => sameId(user, workspace.owner))) {
        members.push({ user: workspace.owner, role: "Admin", joinedAt: new Date() });
    }
    await Workspace.findOneAndUpdate({ _id: workspace._id }, { owner: userId, members }, { runValidators: true });
    await recordActivity({
        user: req.user._id, workspace: workspace._id, action: "transferred", entityType: "workspace",
        entityId: workspace._id, message: `Ownership of "${workspace.name}" was transferred.`,
    });
    await recordNotification({ recipient: userId, workspace: workspace._id, kind: "ownership",
        message: `You now own "${workspace.name}".` });
}, "Workspace ownership transferred.");

export const deleteWorkspace = workspaceChange(async (workspace, req) => {
    await confirmWorkspaceOwner(workspace, req);
    if (workspace.members.some((member) => !sameId(member.user, workspace.owner))) {
        throw httpError(409, "Remove other members before deleting the workspace.");
    }
    const projects = await Project.countDocuments({ workspace: workspace._id });
    if (projects || await Task.countDocuments({ workspace: workspace._id })) {
        throw httpError(409, "An empty workspace is required. Archive it to keep its projects and tasks.");
    }
    if (canCascade()) {
        await Invitation.deleteMany({ workspace: workspace._id });
        await Notification.deleteMany({ workspace: workspace._id });
    }
    await Workspace.findOneAndDelete({ _id: workspace._id });
}, "Workspace deleted.", { allowArchived: true });

export const getWorkspaceWorkload = async (req, res) => {
    const workspace = await verifyWorkspaceAccess(req.params.id, req.user._id);
    const scope = await buildProjectScopeFilter(req.user._id, workspace._id.toString());
    const projects = await Project.find({ ...scope, ...(workspace.kind === "personal" ? {} : { workspace: workspace._id }) }).select("_id");
    const tasks = await Task.find({ project: { $in: projects.map(({ _id }) => _id) } }).select("assignee status");
    const members = [...new Set([String(workspace.owner), ...workspace.members.map(({ user }) => String(user))])];
    const counters = new Map(members.map((id) => [id, { userId: id, open: 0, done: 0 }]));
    let unassigned = 0;
    for (const task of tasks) {
        const counter = counters.get(String(task.assignee));
        if (counter) counter[task.status === "Done" ? "done" : "open"]++;
        else if (task.status !== "Done") unassigned++;
    }
    res.json({ success: true, data: { members: [...counters.values()], unassigned } });
};
