import mongoose from "mongoose";
import TimeEntry from "../models/TimeEntry.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { httpError } from "../utils/httpError.js";
import { calendarPreferences } from "../utils/calendarReminders.js";
import { buildProjectScopeFilter, getProjectAccess, requireActiveProject, sameId } from "../utils/workspaceAccess.js";
import { consistentWrite, lockActiveAccount, lockScope } from "../utils/writeConsistency.js";

function requireId(value) {
    if (!mongoose.isObjectIdOrHexString(value)) throw httpError(400, "Invalid ID.");
}

function serialize(entry, task) {
    return {
        _id: entry._id, startedAt: entry.startedAt, stoppedAt: entry.stoppedAt,
        task: task ? { _id: task._id, title: task.title } : null,
    };
}

async function accessTask(taskId, userId) {
    const task = await Task.findById(taskId).select("_id title project");
    const access = task && await getProjectAccess(task.project, userId);
    return access ? { task, access } : null;
}

export const listTime = async (req, res) => {
    const user = req.user._id;
    const { taskId, page = "1" } = req.query;
    if (typeof page !== "string" || !/^[1-9]\d{0,3}$/.test(page)) throw httpError(400, "Invalid time history page.");
    let specificTask;
    if (taskId !== undefined) {
        requireId(taskId);
        specificTask = (await accessTask(taskId, user))?.task;
        if (!specificTask) throw httpError(404, "Task not found.");
    }
    const criteria = { user, stoppedAt: { $ne: null }, ...(taskId ? { task: taskId } : {}) };
    const [entries, active] = await Promise.all([
        TimeEntry.find(criteria).sort({ startedAt: -1, _id: -1 }).skip((Number(page) - 1) * 25).limit(26),
        TimeEntry.findOne({ user, stoppedAt: null }),
    ]);
    const byId = new Map();
    if (specificTask) {
        byId.set(String(specificTask._id), specificTask);
    } else if (entries.length) {
        const tasks = await Task.find({ _id: { $in: entries.slice(0, 25).map(({ task }) => task) } }).select("_id title project");
        const scope = await buildProjectScopeFilter(user, undefined, "all");
        const projects = await Project.find({ ...scope, _id: { $in: tasks.map(({ project }) => project) } }).select("_id");
        const visible = new Set(projects.map(({ _id }) => String(_id)));
        for (const task of tasks) {
            if (visible.has(String(task.project))) byId.set(String(task._id), task);
        }
    }
    const activeTask = active ? (await accessTask(active.task, user))?.task : null;
    res.json({ success: true, data: {
        now: req.app.locals.calendarNow(),
        timeZone: calendarPreferences(req.user).timeZone,
        active: active ? serialize(active, activeTask) : null,
        entries: entries.slice(0, 25).map((entry) => serialize(entry, byId.get(String(entry.task)))),
        hasMore: entries.length > 25,
    } });
};

export const startTime = async (req, res) => {
    const taskId = req.body?.taskId;
    requireId(taskId);
    const user = req.user._id;
    const { entry, task, created } = await consistentWrite(async () => {
        await lockActiveAccount(user);
        const result = await accessTask(taskId, user);
        if (!result) throw httpError(404, "Task not found.");
        const { task, access } = result;
        requireActiveProject(access.project);
        await lockScope(access);
        const active = await TimeEntry.findOne({ user, stoppedAt: null });
        if (active) {
            if (!sameId(active.task, task._id)) throw httpError(409, "Stop your current timer before starting another.");
            return { entry: active, task, created: false };
        }
        const entry = await TimeEntry.create({ user, task: task._id, startedAt: req.app.locals.calendarNow(), stoppedAt: null });
        return { entry, task, created: true };
    });
    res.status(created ? 201 : 200).json({ success: true, data: serialize(entry, task) });
};

export const stopTime = async (req, res) => {
    const { id } = req.params;
    requireId(id);
    const filter = { _id: id, user: req.user._id };
    const entry = await TimeEntry.findOne(filter);
    if (!entry) throw httpError(404, "Timer not found.");
    const now = req.app.locals.calendarNow();
    const stopped = entry.stoppedAt ? entry : await TimeEntry.findOneAndUpdate({ ...filter, stoppedAt: null }, {
        stoppedAt: now < entry.startedAt ? entry.startedAt : now,
    }, { returnDocument: "after" }) ?? await TimeEntry.findOne(filter);
    if (!stopped) throw httpError(404, "Timer not found.");
    const accessible = await accessTask(stopped.task, req.user._id);
    res.json({ success: true, data: serialize(stopped, accessible?.task) });
};
