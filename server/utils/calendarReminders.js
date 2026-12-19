import Notification from "../models/Notification.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { dayKey, offsetDay, zonedClock } from "./dates.js";
import { buildProjectScopeFilter } from "./workspaceAccess.js";

export const reminderOptions = [-1, 0, 1, 3];

export function calendarPreferences(user) {
    return { timeZone: user.calendar?.timeZone ?? "UTC", reminderDays: user.calendar?.reminderDays ?? -1 };
}

export async function syncCalendarReminders(user, now) {
    const { timeZone, reminderDays } = calendarPreferences(user);
    if (reminderDays === -1) return;
    const { day, hour } = zonedClock(now, timeZone);
    const lastEligible = offsetDay(day, reminderDays - (hour < 9 ? 1 : 0));
    const firstEligible = offsetDay(day, -1);
    const scope = await buildProjectScopeFilter(user._id);
    const projects = await Project.find(scope).select("_id workspace");
    const byId = new Map(projects.map((project) => [String(project._id), project]));
    if (!projects.length) return;

    // Batch unsent reminders, keeping previously handled tasks out of the batch.
    const ranges = [];
    for (let date = firstEligible; date <= lastEligible; date = offsetDay(date, 1)) {
        const delivered = await Notification.distinct("task", { recipient: user._id, kind: "reminder", reminderDay: date });
        ranges.push({
            _id: { $nin: delivered },
            dueDate: { $gte: new Date(date), $lt: new Date(offsetDay(date, 1)) },
        });
    }
    const tasks = await Task.find({
        project: { $in: projects.map(({ _id }) => _id) },
        assignee: user._id, status: { $ne: "Done" }, $or: ranges,
    }).select("title project dueDate").sort({ dueDate: 1, _id: 1 }).limit(50);

    for (const task of tasks) {
        const reminderDay = dayKey(task.dueDate);
        const workspace = byId.get(String(task.project)).workspace ?? null;
        const key = { recipient: user._id, kind: "reminder", reminderDay, task: task._id };
        try {
            await Notification.updateOne(key, { $setOnInsert: {
                workspace, project: task.project,
                message: `Deadline reminder for ${task.title}`,
                createdAt: now, updatedAt: now, readAt: null,
                expiresAt: new Date(now.getTime() + 90 * 86_400_000),
            } }, { upsert: true, timestamps: false });
        } catch (error) {
            if (error.code !== 11000) throw error;
        }
    }
}
