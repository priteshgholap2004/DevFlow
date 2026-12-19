import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Sprint from "../models/Sprint.js";
import DeveloperResource from "../models/DeveloperResource.js";
import GitHubRepository from "../models/GitHubRepository.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import { cleanText, objectIds, textLabels } from "../utils/advancedFields.js";
import { recordActivity } from "../utils/recordActivity.js";
import { buildProjectScopeFilter, canManage as canManageProject, getProjectAccess, projectRole, requireManager, sameId, verifyWorkspaceAccess, workspaceRole } from "../utils/workspaceAccess.js";
import { httpError, validateFields } from "../utils/httpError.js";
import { validateDueDate } from "../utils/dates.js";
import { withProjectStats } from "../utils/syncProjectStats.js";
import { canCascade, consistentWrite, lockActiveAccount, lockScope } from "../utils/writeConsistency.js";

function projectDetails(body, workspace, previous, fields) {
    const updates = {};
    for (const [name, size] of Object.entries({ category: 50, templateName: 100 })) {
        if (body[name] !== undefined) updates[name] = cleanText(body[name], size, name, { empty: true });
    }
    if (body.tags !== undefined) updates.tags = textLabels(body.tags);
    if (body.visibility !== undefined) {
        if (!["workspace", "restricted"].includes(body.visibility) || (!workspace && body.visibility === "restricted")) {
            throw httpError(400, "Only workspace projects can use restricted visibility.");
        }
        updates.visibility = body.visibility;
    }
    if (body.projectMembers !== undefined) {
        updates.projectMembers = objectIds(body.projectMembers, 100, "project members");
        if (updates.projectMembers.some((id) => !workspace || !workspaceRole(workspace, id))) {
            throw httpError(400, "Project members must belong to the workspace.");
        }
    }
    if (body.startDate !== undefined) {
        if (body.startDate !== null && body.startDate !== "") validateDueDate(body.startDate);
        updates.startDate = body.startDate || null;
    }
    const starts = updates.startDate !== undefined ? updates.startDate : previous?.startDate;
    const due = fields.dueDate ?? previous?.dueDate;
    if (starts && new Date(starts) > new Date(due)) throw httpError(400, "Project start must be on or before its due date.");
    if (body.milestones !== undefined) {
        if (!Array.isArray(body.milestones) || body.milestones.length > 30) throw httpError(400, "Use up to 30 milestones.");
        updates.milestones = body.milestones.map((milestone) => {
            validateDueDate(milestone?.dueDate);
            if (typeof milestone.done !== "boolean") throw httpError(400, "Invalid milestone status.");
            return { title: cleanText(milestone.title, 120, "milestone title"), dueDate: milestone.dueDate, done: milestone.done };
        });
    }
    for (const milestone of updates.milestones ?? previous?.milestones ?? []) {
        const date = new Date(milestone.dueDate);
        if (date > new Date(due) || (starts && date < new Date(starts))) {
            throw httpError(400, "Milestones must fall within the project dates.");
        }
    }
    return updates;
}

async function clearIneligibleAssignments(project, workspace, updates) {
    if (updates.projectMembers === undefined && updates.visibility === undefined) return;
    const next = { workspace: project.workspace, owner: project.owner, visibility: updates.visibility ?? project.visibility,
        projectMembers: updates.projectMembers ?? project.projectMembers };
    const tasks = await Task.find({ project: project._id, assignee: { $ne: null } }).select("assignee");
    const ids = tasks.filter((task) => !projectRole(next, workspace, task.assignee)).map((task) => task._id);
    if (!ids.length) return;
    if (!canCascade()) throw httpError(409, "Unassign affected tasks before restricting this project.");
    await Task.updateMany({ _id: { $in: ids } }, { $set: { assignee: null } });
}

function projectFields(body, creating = false) {
    validateFields(body, { name: 160, description: 5000, status: 20, dueDate: 32 });
    const { name, description, status, dueDate } = body;
    if ((creating || name !== undefined) && !name?.trim()) throw httpError(400, "Project name is required.");
    if ((creating || description !== undefined) && !description?.trim()) throw httpError(400, "Project description is required.");
    if (status !== undefined && !["Active", "Review", "Completed"].includes(status)) throw httpError(400, "Invalid project status.");
    if (creating || dueDate !== undefined) validateDueDate(dueDate);
    return Object.fromEntries(Object.entries({ name: name?.trim(), description: description?.trim(), status, dueDate }).filter(([, value]) => value !== undefined));
}

function projectEvent(user, project, action) {
    return recordActivity({
        user,
        workspace: project.workspace || null,
        action,
        entityType: "project",
        entityId: project._id,
        projectRef: project._id,
        publicDeletion: action === "deleted" && project.visibility !== "restricted",
        entityName: project.name,
        message: `${action[0].toUpperCase()}${action.slice(1)} project "${project.name}"`,
    });
}

export const createProject = async (req, res) => {
    const fields = projectFields(req.body, true);
    const owner = req.user._id;
    const project = await consistentWrite(async () => {
        await lockActiveAccount(owner);
        const workspace = req.body.workspace == null ? null : await verifyWorkspaceAccess(req.body.workspace, owner);
        if (workspace) {
            requireManager(workspaceRole(workspace, owner));
            await lockScope({ workspace });
        }
        const created = await Project.create({ ...fields, ...projectDetails(req.body, workspace, null, fields), owner, workspace: workspace?._id ?? null });
        await projectEvent(owner, created, "created");
        return created;
    });
    const [data] = await withProjectStats([project]);
    res.status(201).json({ success: true, message: "Project created successfully", data });
};

export const getProjects = async (req, res) => {
    const { workspaceId, archive = "active" } = req.query;
    if (!["active", "archived", "all"].includes(archive)) throw httpError(400, "Invalid project archive filter.");
    const filter = await buildProjectScopeFilter(req.user._id, workspaceId, archive);
    const data = await withProjectStats(await Project.find(filter).sort({ createdAt: -1 }));
    res.json({ success: true, count: data.length, data });
};

async function requireProject(projectId, userId) {
    const access = await getProjectAccess(projectId, userId);
    if (!access) throw httpError(404, "Project not found");
    return access;
}

export const getProjectById = async (req, res) => {
    const access = await requireProject(req.params.id, req.user._id);
    const { project } = access;
    const [data] = await withProjectStats([project]);
    const people = access.workspace ? [...new Set([String(access.workspace.owner), ...access.workspace.members.map(({ user }) => String(user))])] : [String(project.owner)];
    const assignees = await User.find({ _id: { $in: people.filter((id) => projectRole(project, access.workspace, id)) }, deletedAt: null }).select("name");
    const roster = canManageProject(access.role) ? await User.find({ _id: { $in: people }, deletedAt: null }).select("name") : [];
    const person = ({ _id, name }) => ({ _id, name });
    res.json({ success: true, data: { ...data, workspaceArchived: Boolean(access.workspace?.archivedAt), canManage: canManageProject(access.role), assignees: assignees.map(person), roster: roster.map(person) } });
};

export const updateProject = async (req, res) => {
    const updates = projectFields(req.body);
    const project = await consistentWrite(async () => {
        const access = await requireProject(req.params.id, req.user._id);
        requireManager(access.role);
        if (req.body.workspace !== undefined && !sameId(req.body.workspace, access.project.workspace)) {
            throw httpError(409, "Projects cannot move between workspaces.");
        }
        await lockScope(access);
        const metadata = projectDetails(req.body, access.workspace, access.project, updates);
        if (!Object.keys(updates).length && !Object.keys(metadata).length) return access.project;
        await clearIneligibleAssignments(access.project, access.workspace, metadata);
        const updated = await Project.findOneAndUpdate({ _id: access.project._id }, { ...updates, ...metadata }, {
            returnDocument: "after",
            runValidators: true,
        });
        await projectEvent(req.user._id, updated, "updated");
        return updated;
    });
    const [data] = await withProjectStats([project]);
    res.json({ success: true, message: "Project updated successfully", data });
};

export const deleteProject = async (req, res) => {
    await consistentWrite(async () => {
        const access = await requireProject(req.params.id, req.user._id);
        requireManager(access.role);
        await lockScope(access);
        const tasks = { project: access.project._id };
        if (!canCascade() && (await Task.countDocuments(tasks) || await Sprint.countDocuments(tasks) ||
            await DeveloperResource.countDocuments(tasks) || await GitHubRepository.countDocuments(tasks))) {
            throw httpError(409, "Remove project tasks, sprints, resources, and repository links first or use a MongoDB replica set.");
        }
        await Task.deleteMany(tasks);
        await Sprint.deleteMany(tasks);
        await DeveloperResource.deleteMany(tasks);
        await GitHubRepository.deleteMany(tasks);
        await Project.findOneAndDelete({ _id: access.project._id });
        await projectEvent(req.user._id, access.project, "deleted");
    });
    res.json({ success: true, message: "Project deleted successfully" });
};

export const setProjectArchive = async (req, res) => {
    if (typeof req.body?.archived !== "boolean") throw httpError(400, "Choose archive or restore.");
    const project = await consistentWrite(async () => {
        const access = await requireProject(req.params.id, req.user._id);
        requireManager(access.role);
        await lockScope(access);
        if (Boolean(access.project.archivedAt) === req.body.archived) return access.project;
        const saved = await Project.findOneAndUpdate({ _id: access.project._id }, {
            archivedAt: req.body.archived ? new Date() : null,
        }, { returnDocument: "after" });
        await projectEvent(req.user._id, saved, req.body.archived ? "archived" : "restored");
        return saved;
    });
    res.json({ success: true, data: project });
};

function shiftDate(date, offset) {
    return date ? new Date(new Date(date).getTime() + offset) : null;
}

export const cloneProjectTemplate = async (req, res) => {
    const fields = projectFields({ name: req.body?.name, description: "Template", dueDate: req.body?.dueDate }, true);
    const project = await consistentWrite(async () => {
        const access = await requireProject(req.params.id, req.user._id);
        requireManager(access.role);
        await lockScope(access);
        await lockActiveAccount(req.user._id);
        const source = access.project;
        if (!source.templateName) throw httpError(409, "Save the source project as a template first.");
        const tasks = await Task.find({ project: source._id }).select("title description dueDate priority labels parent dependencies position kind storyPoints").limit(101);
        if (tasks.length > 100) throw httpError(409, "Templates can copy up to 100 tasks.");
        if (tasks.length && !canCascade()) throw httpError(409, "Copying template tasks requires a MongoDB replica set.");
        const offset = new Date(fields.dueDate) - new Date(source.dueDate);
        const created = await Project.create({
            name: fields.name, description: source.description, dueDate: fields.dueDate,
            owner: req.user._id, workspace: source.workspace, startDate: shiftDate(source.startDate, offset),
            tags: source.tags ?? [], category: source.category ?? "", visibility: source.visibility ?? "workspace",
            projectMembers: (source.projectMembers ?? []).filter((id) => access.workspace && workspaceRole(access.workspace, id)),
            milestones: (source.milestones ?? []).map((item) => ({
                title: item.title, done: false, dueDate: shiftDate(item.dueDate, offset),
            })),
        });
        const ids = new Map(tasks.map((task) => [String(task._id), new mongoose.Types.ObjectId()]));
        for (const task of tasks) {
            await Task.create({
                _id: ids.get(String(task._id)), project: created._id, workspace: created.workspace, owner: req.user._id,
                title: task.title, description: task.description, priority: task.priority, labels: task.labels ?? [],
                kind: task.kind ?? "task", storyPoints: task.storyPoints ?? null,
                dueDate: shiftDate(task.dueDate, offset), status: "Todo", position: task.position ?? null,
                parent: ids.get(String(task.parent)) ?? null,
                dependencies: (task.dependencies ?? []).map((id) => ids.get(String(id))).filter(Boolean),
            });
        }
        await projectEvent(req.user._id, created, "created from template");
        return created;
    });
    const [data] = await withProjectStats([project]);
    res.status(201).json({ success: true, data });
};
