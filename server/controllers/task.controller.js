import mongoose from "mongoose";
import Project from "../models/Project.js";
import Sprint from "../models/Sprint.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { recordActivity } from "../utils/recordActivity.js";
import { recordNotification } from "../utils/notifications.js";
import { buildProjectScopeFilter, canManage, getProjectAccess, projectRole, requireActiveProject, requireManager, sameId } from "../utils/workspaceAccess.js";
import { httpError, validateFields } from "../utils/httpError.js";
import { validateDueDate } from "../utils/dates.js";
import { canCascade, consistentWrite, lockScope } from "../utils/writeConsistency.js";

import { objectIds, textLabels } from "../utils/advancedFields.js";
import { compareTaskOrder, historyWith, taskRank, validateTaskStructure } from "../utils/taskStructure.js";
import { sprintDelta } from "../utils/sprintReporting.js";

const statuses = ["Todo", "In Progress", "Review", "Done"];
const priorities = ["low", "medium", "high"];

function taskFields(body, creating = false) {
    validateFields(body, { title: 240, description: 5000, status: 20, priority: 10, dueDate: 32 });
    const { title, description, project, assignee, status, priority, dueDate, kind } = body;
    const parent = body.parent === "" ? null : body.parent;
    if (parent != null && !mongoose.isObjectIdOrHexString(parent)) throw httpError(400, "Invalid parent task.");
    const dependencies = body.dependencies === undefined ? undefined : objectIds(body.dependencies, 30, "dependencies");
    const labels = body.labels === undefined ? undefined : textLabels(body.labels);
    if ((creating || title !== undefined) && !title?.trim()) throw httpError(400, "Task title is required.");
    if ((creating || project !== undefined) && !mongoose.isObjectIdOrHexString(project)) throw httpError(400, "Invalid project ID.");
    if (status !== undefined && !statuses.includes(status)) throw httpError(400, "Invalid task status.");
    if (priority !== undefined && !priorities.includes(priority)) throw httpError(400, "Invalid priority.");
    if (kind !== undefined && !["task", "bug"].includes(kind)) throw httpError(400, "Invalid work item type.");
    if (creating || dueDate !== undefined) validateDueDate(dueDate);
    return Object.fromEntries(Object.entries({
        title: title?.trim(), description: description?.trim(), project,
        assignee: assignee === "" ? null : assignee, status, priority, dueDate, kind,
        parent: parent == null ? parent : String(parent).toLowerCase(), dependencies, labels,
    }).filter(([, value]) => value !== undefined));
}

async function eligibleAssignee(assignee, access) {
    if (assignee == null) return;
    if (!mongoose.isObjectIdOrHexString(assignee)) throw httpError(400, "Invalid assignee ID.");
    const eligible = projectRole(access.project, access.workspace, assignee);
    if (!eligible || !await User.findById(assignee).select("_id")) {
        throw httpError(400, "Assignee must have access to the project.");
    }
}

function populateTaskQuery(query) {
    return query.select("-checklist -comments -history").populate("project", "name status").populate("assignee", "name email avatar");
}

export function taskEvent(user, access, task, action, analytics, createdAt) {
    return recordActivity({
        user, workspace: access.project.workspace || null, action, entityType: "task",
        entityId: task._id, entityName: task.title, projectRef: access.project._id,
        analytics, createdAt,
        message: `${action[0].toUpperCase()}${action.slice(1)} task "${task.title}" in ${access.project.name}`,
    });
}

async function notifyAssignment(task, access, actor, assignee) {
    if (!assignee || sameId(assignee, actor)) return;
    await recordNotification({
        recipient: assignee, workspace: access.project.workspace, project: access.project._id, task: task._id,
        kind: "assignment", message: `You were assigned "${task.title}".`,
    });
}

export async function createTaskInProject(access, user, fields) {
    const created = await Task.create({
        ...fields, project: access.project._id, owner: user, workspace: access.project.workspace || null,
        completedAt: fields.status === "Done" ? new Date() : null,
        history: historyWith({}, user, "created", fields.title),
    });
    await taskEvent(user, access, created, "created", created.completedAt ? { transition: "completed" } : undefined, created.completedAt ?? undefined);
    await notifyAssignment(created, access, user, fields.assignee);
    return created;
}

export const createTask = async (req, res) => {
    const fields = taskFields(req.body, true);
    const task = await consistentWrite(async () => {
        const access = await getProjectAccess(fields.project, req.user._id);
        if (!access) throw httpError(404, "Project not found.");
        requireActiveProject(access.project);
        await lockScope(access);
        await eligibleAssignee(fields.assignee, access);
        await validateTaskStructure(access.project._id, null, fields);
        const created = await createTaskInProject(access, req.user._id, fields);
        return populateTaskQuery(Task.findById(created._id));
    });
    res.status(201).json({ success: true, message: "Task created successfully", data: task });
};

async function listTasks(filter, res) {
    const data = await populateTaskQuery(Task.find(filter)).sort({ dueDate: 1, createdAt: -1 });
    res.json({ success: true, count: data.length, data });
}

export const getTasks = async (req, res) => {
    const { project, status, priority, workspaceId, mine } = req.query;
    if (mine !== undefined && mine !== "true") throw httpError(400, "Invalid My Tasks filter.");
    if (project !== undefined && project !== "all" && !mongoose.isObjectIdOrHexString(project)) throw httpError(400, "Invalid project ID.");
    if (status !== undefined && status !== "all" && !statuses.includes(status)) throw httpError(400, "Invalid task status.");
    if (priority !== undefined && priority !== "all" && !priorities.includes(priority)) throw httpError(400, "Invalid priority.");
    const scope = await buildProjectScopeFilter(req.user._id, workspaceId);
    const projects = await Project.find({ ...scope, ...(project && project !== "all" ? { _id: project } : {}) }).select("_id");
    const filter = { project: { $in: projects.map((entry) => entry._id) } };
    if (status && status !== "all") filter.status = status;
    if (priority && priority !== "all") filter.priority = priority;
    if (mine === "true") filter.assignee = req.user._id;
    await listTasks(filter, res);
};

export const getTasksByProject = async (req, res) => {
    const access = await getProjectAccess(req.params.id, req.user._id);
    if (!access) throw httpError(404, "Project not found.");
    await listTasks({ project: access.project._id }, res);
};

export async function requireTask(id, userId, includeAttachments = false) {
    if (!mongoose.isObjectIdOrHexString(id)) throw httpError(400, "Invalid task ID.");
    const query = Task.findById(id);
    const task = await (includeAttachments ? query.select("+attachments") : query);
    const access = task && await getProjectAccess(task.project, userId);
    if (!access) throw httpError(404, "Task not found.");
    return { task, access };
}

export function canEditTask(task, access, user) {
    return canManage(access.role) || sameId(task.owner, user) || sameId(task.assignee, user);
}

export function requireTaskEdit(task, access, user) {
    requireActiveProject(access.project);
    if (!canEditTask(task, access, user)) throw httpError(403, "Members can edit tasks they created or are assigned to.");
}

async function hasReferences(task) {
    if (await Task.countDocuments({ project: task.project, $or: [{ parent: task._id }, { dependencies: task._id }] })) {
        throw httpError(409, "Remove parent and dependency links to this task first.");
    }
}

async function updateTaskData(id, user, body, move = false) {
    const updates = taskFields(body);
    return consistentWrite(async () => {
        const { task, access } = await requireTask(id, user);
        requireTaskEdit(task, access, user);
        await lockScope(access);
        let target = access;
        if (updates.project && !sameId(updates.project, task.project)) {
            if (task.sprint) throw httpError(409, "Remove this task from its sprint before moving it.");
            target = await getProjectAccess(updates.project, user);
            if (!target) throw httpError(404, "Target project not found.");
            if (!sameId(target.project.workspace, access.project.workspace)) {
                throw httpError(409, "Tasks cannot move between workspaces.");
            }
            requireActiveProject(target.project);
            if (target.project.visibility === "restricted" || access.project.visibility === "restricted") {
                throw httpError(409, "Tasks cannot be transferred into or out of restricted projects.");
            }
            if (!access.workspace) await lockScope(target);
            await hasReferences(task);
            if (task.parent || task.dependencies?.length) throw httpError(409, "Remove this task’s relationships before moving it.");
            await eligibleAssignee(updates.assignee === undefined ? task.assignee : updates.assignee, target);
        } else {
            await eligibleAssignee(updates.assignee, target);
        }

        if (!Object.keys(updates).length) return populateTaskQuery(Task.findById(task._id));
        const fields = { ...updates, workspace: target.project.workspace || null };
        if (!sameId(task.project, target.project._id)) {
            fields.githubSource = null;
            fields.githubReference = null;
        }
        if (fields.parent !== undefined || fields.dependencies !== undefined) {
            await validateTaskStructure(target.project._id, task._id, {
                parent: fields.parent === undefined ? task.parent : fields.parent,
                dependencies: fields.dependencies ?? task.dependencies,
            });
        }
        if (move || (updates.status && updates.status !== task.status) || !sameId(task.project, target.project._id)) {
            fields.position = await boardPosition(target.project._id, task, updates.status ?? task.status, move ? body.before : undefined);
        }
        fields.history = historyWith(task, user, "updated", updates.status && updates.status !== task.status ? `${task.status} → ${updates.status}` : Object.keys(updates).join(", "));
        const completed = updates.status === "Done" && task.status !== "Done";
        const reopened = updates.status && task.status === "Done" && updates.status !== "Done";
        if (completed) fields.completedAt = new Date();
        else if (reopened) {
            fields.completedAt = null;
            if (task.sprint && await Sprint.findOne({ _id: task.sprint, project: task.project, state: "completed" })) {
                fields.sprint = null;
                fields.history = historyWith(task, user, "updated", `Done → ${updates.status}, returned to backlog`);
            }
        }

        const updated = await populateTaskQuery(Task.findOneAndUpdate({ _id: task._id }, fields, {
            returnDocument: "after", runValidators: true,
        }));
        const transition = completed ? "completed" : reopened ? "reopened" : undefined;
        const delta = transition ? await sprintDelta(target.project._id, task, updated) : undefined;
        await taskEvent(user, target, updated, completed ? "completed" : "updated",
            transition ? { ...delta, transition } : undefined, completed ? fields.completedAt : undefined);
        if (updates.assignee && !sameId(task.assignee, updates.assignee)) {
            await notifyAssignment(updated, target, user, updates.assignee);
        }
        return updated;
    });
}

export const updateTask = async (req, res) => {
    const data = await updateTaskData(req.params.id, req.user._id, req.body);
    res.json({ success: true, message: "Task updated successfully", data });
};

export const deleteTask = async (req, res) => {
    await consistentWrite(async () => {
        const { task, access } = await requireTask(req.params.id, req.user._id);
        requireManager(access.role);
        requireActiveProject(access.project);
        await lockScope(access);
        await hasReferences(task);
        await Task.findOneAndDelete({ _id: task._id });
        await taskEvent(req.user._id, access, task, "deleted", await sprintDelta(task.project, task, null));
    });
    res.json({ success: true, message: "Task deleted successfully" });
};

async function boardPosition(project, moving, status, before) {
    const siblings = (await Task.find({ project, status, _id: { $ne: moving._id } }).select("position createdAt")).sort(compareTaskOrder);
    const index = before == null ? siblings.length : siblings.findIndex((task) => sameId(task._id, before));
    if (index < 0) throw httpError(409, "The destination changed. Refresh the board.");
    if (!siblings.length) return Date.now();
    function between() {
        const left = siblings[index - 1] ? taskRank(siblings[index - 1]) : taskRank(siblings[0]) - 2048;
        const right = siblings[index] ? taskRank(siblings[index]) : left + 2048;
        const value = left + (right - left) / 2;
        return value > left && value < right ? value : null;
    }
    const value = between();
    if (value !== null) return value;
    if (!canCascade() || siblings.length > 500) throw httpError(409, "This column needs reordering on a replica set.");
    const start = Date.now();
    for (const [i, task] of siblings.entries()) {
        task.position = start + i * 1024;
        await Task.findOneAndUpdate({ _id: task._id }, { position: task.position }, { timestamps: false });
    }
    return between();
}

export const moveTask = async (req, res) => {
    validateFields(req.body, { status: 20 });
    if (!statuses.includes(req.body.status)) throw httpError(400, "Invalid task status.");
    const before = req.body.before ?? null;
    if (before !== null && !mongoose.isObjectIdOrHexString(before)) throw httpError(400, "Invalid board target.");
    const data = await updateTaskData(req.params.id, req.user._id, { status: req.body.status, before }, true);
    res.json({ success: true, data });
};

export const bulkUpdateTasks = async (req, res) => {
    const ids = objectIds(req.body?.ids, 50, "task selection");
    const patch = req.body?.changes;
    validateFields(patch, { status: 20, priority: 10 });
    const changes = Object.fromEntries(Object.entries(patch).filter(([key]) => ["status", "priority", "assignee", "labels"].includes(key)));
    if (!ids.length || !Object.keys(changes).length) throw httpError(400, "Select tasks and at least one change.");
    taskFields(changes);
    const results = [];
    for (const id of ids) {
        try {
            await updateTaskData(id, req.user._id, changes);
            results.push({ id, success: true });
        } catch (error) {
            const status = error.status ?? 500;
            results.push({ id, success: false, status, message: status >= 500 ? "Update failed." : error.message });
        }
    }
    res.json({ success: true, data: results });
};
