import { setTimeout as delay } from "node:timers/promises";
import Invitation from "../models/Invitation.js";
import Notification from "../models/Notification.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import { httpError } from "../utils/httpError.js";
import { dayKey } from "../utils/dates.js";
import { calendarPreferences, syncCalendarReminders } from "../utils/calendarReminders.js";
import { buildProjectScopeFilter, getAccessibleWorkspaces, verifyWorkspaceAccess } from "../utils/workspaceAccess.js";

const streams = new Map();

async function notificationScope(user, workspaceId) {
    const now = new Date();
    const workspace = workspaceId ? await verifyWorkspaceAccess(workspaceId, user._id) : null;
    const visibleWorkspaces = workspace ? [workspace] : await getAccessibleWorkspaces(user._id);
    const projectFilter = await buildProjectScopeFilter(user._id, workspaceId, "all");
    const projects = await Project.find(projectFilter).select("_id archivedAt workspace");
    const taskKinds = ["assignment", "mention"];
    const includeReminders = calendarPreferences(user).reminderDays !== -1;
    const referenced = await Notification.distinct("task", {
        recipient: user._id, kind: { $in: includeReminders ? [...taskKinds, "reminder"] : taskKinds }, expiresAt: { $gt: now },
        ...(workspace ? { workspace: workspace._id } : {}),
    });
    const tasks = await Task.find({ _id: { $in: referenced }, project: { $in: projects.map(({ _id }) => _id) } })
        .select("_id project assignee dueDate status");
    const activeWorkspaces = new Set(visibleWorkspaces.filter(({ archivedAt }) => !archivedAt).map(({ _id }) => String(_id)));
    const reminderProjects = new Set(projects.filter((project) => !project.archivedAt && (
        !project.workspace || activeWorkspaces.has(String(project.workspace))
    )).map(({ _id }) => String(_id)));
    const reminders = includeReminders ? tasks.filter((task) => task.status !== "Done" && task.dueDate &&
        String(task.assignee) === String(user._id) && reminderProjects.has(String(task.project))) : [];
    const reminderTasksByDay = new Map();
    for (const task of reminders) {
        const day = dayKey(task.dueDate);
        if (!reminderTasksByDay.has(day)) reminderTasksByDay.set(day, []);
        reminderTasksByDay.get(day).push(task._id);
    }
    const invites = user.emailVerifiedAt ? await Invitation.find({
        email: user.email, state: "pending", expiresAt: { $gt: now },
        ...(workspace ? { workspace: workspace._id } : {}),
    }).select("workspace") : [];
    const inviteWorkspaces = await Workspace.find({
        _id: { $in: invites.map(({ workspace }) => workspace) }, archivedAt: null,
    }).select("_id");
    const activeInvites = new Set(inviteWorkspaces.map(({ _id }) => String(_id)));
    return {
        recipient: user._id, expiresAt: { $gt: now },
        $or: [
            { kind: { $in: taskKinds }, task: { $in: tasks.map(({ _id }) => _id) } },
            ...[...reminderTasksByDay].map(([reminderDay, ids]) => ({ kind: "reminder", reminderDay, task: { $in: ids } })),
            { kind: "ownership", workspace: { $in: visibleWorkspaces.map(({ _id }) => _id) } },
            { kind: "invitation", invitation: { $in: invites.filter((invite) => activeInvites.has(String(invite.workspace))).map(({ _id }) => _id) } },
        ],
    };
}

function requestedWorkspace(req) {
    const id = req.query.workspaceId;
    if (id !== undefined && (typeof id !== "string" || !id || id === "all")) throw httpError(400, "Invalid workspace ID.");
    return id;
}

async function snapshot(user, workspaceId, limit = 12) {
    const filter = await notificationScope(user, workspaceId);
    const [items, unreadCount] = await Promise.all([
        Notification.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit),
        Notification.countDocuments({ ...filter, readAt: null }),
    ]);
    return {
        unreadCount,
        data: items.map(({ _id, kind, message, task, workspace, createdAt, readAt }) => ({
            _id, kind, message, task, workspace, createdAt, isRead: Boolean(readAt),
        })),
    };
}

export const listNotifications = async (req, res) => {
    const workspaceId = requestedWorkspace(req);
    if (!workspaceId) await syncCalendarReminders(req.user, req.app.locals.calendarNow());
    const data = await snapshot(req.user, workspaceId);
    res.set("Cache-Control", "private, no-store").json({ success: true, ...data });
};

export const markNotificationsRead = async (req, res) => {
    const filter = await notificationScope(req.user, requestedWorkspace(req));
    await Notification.updateMany({ ...filter, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ success: true });
};

function fingerprint({ data, unreadCount }) {
    return JSON.stringify([unreadCount, data.map(({ _id, isRead }) => [String(_id), isRead])]);
}

export const streamNotifications = async (req, res) => {
    const workspaceId = requestedWorkspace(req);
    const key = String(req.user._id);
    const count = streams.get(key) ?? 0;
    if (count >= 4) throw httpError(429, "Too many notification connections.");
    // Acquire a slot synchronously before asynchronous authorization checks.
    streams.set(key, count + 1);
    const controller = new AbortController();
    const close = () => {
        controller.abort();
        const remaining = (streams.get(key) ?? 1) - 1;
        if (remaining) streams.set(key, remaining);
        else streams.delete(key);
    };
    res.once("close", close);
    try {
        if (!workspaceId) await syncCalendarReminders(req.user, req.app.locals.calendarNow());
        let nextReminderCheck = Date.now() + 60_000;
        let previous = fingerprint(await snapshot(req.user, workspaceId));
        if (controller.signal.aborted) return;
        res.set({
            "Content-Type": "text/event-stream",
            "Cache-Control": "private, no-store, no-transform",
            "X-Accel-Buffering": "no",
        }).flushHeaders();
        res.write("event: sync\ndata: {}\n\n");
        const started = Date.now();
        const poll = req.app.locals.notificationPollMs;
        while (!controller.signal.aborted && Date.now() - started < 120_000) {
            await delay(poll, undefined, { signal: controller.signal });
            if (Date.now() >= req.authExpiresAt) break;
            const account = await User.findById(req.user._id).select("email emailVerifiedAt sessionVersion deletedAt calendar");
            if (!account || account.deletedAt || (account.sessionVersion ?? 0) !== (req.user.sessionVersion ?? 0)) break;
            if (!workspaceId && Date.now() >= nextReminderCheck) {
                await syncCalendarReminders(account, req.app.locals.calendarNow());
                nextReminderCheck = Date.now() + 60_000;
            }
            const next = fingerprint(await snapshot(account, workspaceId));
            if (controller.signal.aborted) break;
            const writable = res.write(next === previous ? ": keepalive\n\n" : "event: sync\ndata: {}\n\n");
            if (!writable) break;
            previous = next;
        }
    } catch (error) {
        if (!res.headersSent && !controller.signal.aborted) throw error;
    } finally {
        if (res.headersSent && !res.writableEnded && !controller.signal.aborted) res.end();
    }
};
