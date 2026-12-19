import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Project from "../models/Project.js";
import Sprint from "../models/Sprint.js";
import Task from "../models/Task.js";
import TimeEntry from "../models/TimeEntry.js";
import User from "../models/User.js";
import { dayKey, offsetDay, validateDueDate } from "./dates.js";
import { httpError } from "./httpError.js";
import { remainingPoints } from "./sprintReporting.js";
import { buildProjectScopeFilter } from "./workspaceAccess.js";

const dayMs = 86_400_000;

export const reportNotes = [
    "Dates use UTC. Workload and project completion are current snapshots.",
    "Completion events include recorded transitions. A reopened task can complete again. Older activity and completion timestamps may be incomplete.",
    "Reopens are counted from explicit reporting events. Older reopen activity may be missing.",
    "Time covers completed entries you recorded on currently visible tasks. Time outside the selected dates is excluded.",
    "Sprint velocity uses saved completion totals. Burndown needs a recorded starting point and task changes.",
];

function parseFilters(query, now) {
    const today = dayKey(now);
    const { workspaceId, projectId, sprintId, end = today, start = offsetDay(today, -29) } = query;
    for (const day of [start, end]) {
        if (typeof day !== "string" || day.length !== 10) throw httpError(400, "Use YYYY-MM-DD report dates.");
        validateDueDate(day);
    }
    const from = new Date(start);
    const to = new Date(offsetDay(end, 1));
    if (end < start || to - from > 90 * dayMs || end > today) {
        throw httpError(400, "Choose up to 90 days ending today or earlier.");
    }
    for (const id of [projectId, sprintId]) {
        if (id !== undefined && (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id))) {
            throw httpError(400, "Invalid project or sprint ID.");
        }
    }
    return { start, end, from, to, today, workspaceId, projectId, sprintId };
}

async function bounded(query, limit, label) {
    const results = await query.limit(limit + 1);
    if (results.length > limit) throw httpError(422, `Too many ${label} for one report. Narrow the date range or choose a project.`);
    return results;
}

function dailyRows(start, end) {
    const days = new Map();
    for (let day = start; day <= end; day = offsetDay(day, 1)) {
        days.set(day, { date: day, created: 0, completed: 0, reopened: 0, timeMs: 0 });
    }
    return days;
}

function completionTrends(tasks, events, days) {
    const taskProjects = new Map(tasks.map(({ _id, project }) => [String(_id), String(project)]));
    const completedEvents = new Map();
    for (const entry of events) {
        const taskId = String(entry.entityId);
        if (taskProjects.get(taskId) !== String(entry.projectRef)) continue;
        const day = days.get(dayKey(entry.createdAt));
        if (entry.analytics?.transition === "reopened") {
            if (day) day.reopened++;
        } else {
            if (day) day.completed++;
            if (!completedEvents.has(taskId)) completedEvents.set(taskId, []);
            completedEvents.get(taskId).push(new Date(entry.createdAt).getTime());
        }
    }
    let undatedCompleted = 0;
    for (const task of tasks) {
        const created = task.createdAt && days.get(dayKey(task.createdAt));
        if (created) created.created++;
        if (task.status !== "Done") continue;
        if (!task.completedAt) {
            undatedCompleted++;
            continue;
        }
        const instant = new Date(task.completedAt).getTime();
        const day = days.get(dayKey(task.completedAt));
        const accountedFor = completedEvents.get(String(task._id))?.some((time) => Math.abs(time - instant) <= 120_000);
        if (day && !accountedFor) day.completed++;
    }
    return undatedCompleted;
}

function addTime(entries, days, taskProjects, projects, filters) {
    let timeMs = 0;
    for (const entry of entries) {
        const project = projects.get(taskProjects.get(String(entry.task)));
        if (!project) continue;
        let cursor = Math.max(new Date(entry.startedAt).getTime(), Number(filters.from));
        const finish = Math.min(new Date(entry.stoppedAt).getTime(), Number(filters.to));
        while (cursor < finish) {
            const day = dayKey(cursor);
            const next = Math.min(Number(new Date(offsetDay(day, 1))), finish);
            const duration = next - cursor;
            days.get(day).timeMs += duration;
            project.timeMs += duration;
            timeMs += duration;
            cursor = next;
        }
    }
    return timeMs;
}

function addSnapshots(projects, tasks, today) {
    const workload = new Map();
    const summary = { projects: projects.size, tasks: 0, done: 0, overdue: 0 };
    for (const task of tasks) {
        const project = projects.get(String(task.project));
        const assigneeId = task.assignee ? String(task.assignee) : null;
        const row = workload.get(assigneeId) ?? { assigneeId, open: 0, done: 0, overdue: 0 };
        project.tasks++;
        summary.tasks++;
        if (task.status === "Done") {
            row.done++;
            project.done++;
            summary.done++;
        } else {
            row.open++;
            if (task.dueDate && dayKey(task.dueDate) < today) {
                row.overdue++;
                project.overdue++;
                summary.overdue++;
            }
        }
        workload.set(assigneeId, row);
    }
    return { summary, workload };
}

const sprintLabel = (sprint, projects) => ({
    _id: sprint._id, name: sprint.name, project: projects.get(String(sprint.project))?.name,
    state: sprint.state, completedAt: sprint.completedAt,
});

async function sprintBurndown(sprint, tasks, projects, days, now) {
    if (!sprint) return null;
    const result = { ...sprintLabel(sprint, projects), points: [] };
    if (!sprint.reportingStartedAt || !Number.isInteger(sprint.startingRemainingPoints)) {
        return { ...result, reason: "This sprint has no recorded burndown baseline." };
    }
    const end = sprint.completedAt ?? now;
    const events = await bounded(Activity.find({
        projectRef: sprint.project, "analytics.sprint": sprint._id,
        createdAt: { $gte: new Date(sprint.reportingStartedAt), $lte: new Date(end) },
    }).select("analytics createdAt").sort({ createdAt: 1, _id: 1 }), 20_000, "sprint changes");
    const latest = sprint.state === "completed" && sprint.totals
        ? sprint.totals.committedPoints - sprint.totals.completedPoints
        : tasks.filter((task) => String(task.sprint) === String(sprint._id)).reduce((total, task) => total + remainingPoints(task), 0);
    if (events.reduce((value, { analytics }) => value + analytics.delta, sprint.startingRemainingPoints) !== latest) {
        return { ...result, reason: "The recorded sprint changes do not cover the current totals." };
    }
    let points = sprint.startingRemainingPoints;
    let index = 0;
    const startDay = dayKey(sprint.reportingStartedAt);
    const endDay = dayKey(end);
    for (const date of days.keys()) {
        if (date < startDay || date > endDay) continue;
        while (index < events.length && dayKey(events[index].createdAt) <= date) {
            points += events[index].analytics.delta;
            index++;
        }
        result.points.push({ date, remaining: points });
    }
    if (!result.points.length) result.reason = "No recorded sprint days overlap the selected dates.";
    return result;
}

export async function buildAnalyticsReport(userId, query, now = new Date()) {
    const filters = parseFilters(query, now);
    const scope = await buildProjectScopeFilter(userId, filters.workspaceId);
    const projectDocuments = await bounded(Project.find(scope).select("_id name status").sort({ name: 1, _id: 1 }), 500, "visible projects");
    const options = projectDocuments.map(({ _id, name }) => ({ _id, name }));
    const scoped = filters.projectId ? projectDocuments.filter(({ _id }) => String(_id) === filters.projectId.toLowerCase()) : projectDocuments;
    if (filters.projectId && !scoped.length) throw httpError(404, "Project not found in this report scope.");
    const projectIds = scoped.map(({ _id }) => _id);
    const projectIndex = new Map(scoped.map(({ _id, name, status }) => [String(_id), { _id, name, status, tasks: 0, done: 0, overdue: 0, timeMs: 0 }]));
    const taskFilter = { project: { $in: projectIds } };
    const fromMs = Number(filters.from);
    const toMs = Number(filters.to);
    const [tasks, events, sprints, chosenSprint] = await Promise.all([
        bounded(Task.find(taskFilter).select("_id project status dueDate createdAt completedAt sprint storyPoints assignee"), 12_000, "tasks"),
        bounded(Activity.find({
            projectRef: { $in: projectIds }, entityType: "task",
            createdAt: { $gte: new Date(fromMs - 120_000), $lt: new Date(toMs + 120_000) },
            $or: [{ action: "completed" }, { "analytics.transition": { $in: ["completed", "reopened"] } }],
        }).select("analytics projectRef entityId createdAt"), 20_000, "completion events"),
        bounded(Sprint.find({ ...taskFilter, $or: [
            { state: "active" }, { state: "completed", completedAt: { $gte: filters.from, $lt: filters.to } },
        ] }).sort({ completedAt: -1, startDate: -1, _id: -1 }), 500, "sprints"),
        filters.sprintId ? Sprint.findOne({ ...taskFilter, _id: filters.sprintId, state: { $in: ["active", "completed"] } }) : null,
    ]);
    if (filters.sprintId && !chosenSprint) throw httpError(404, "Sprint not found in this report scope.");
    const taskProjects = new Map(tasks.map(({ _id, project }) => [String(_id), String(project)]));
    const days = dailyRows(filters.start, filters.end);
    const undatedCompleted = completionTrends(tasks, events, days);
    const { summary, workload } = addSnapshots(projectIndex, tasks, filters.today);
    const [entries, people, burndown] = await Promise.all([
        bounded(TimeEntry.find({
            user: userId, task: { $in: tasks.map(({ _id }) => _id) },
            startedAt: { $lt: filters.to }, stoppedAt: { $gt: filters.from },
        }).select("task startedAt stoppedAt"), 12_000, "time entries"),
        User.find({ _id: { $in: [...workload.keys()].filter(Boolean) }, deletedAt: null }).select("name"),
        sprintBurndown(chosenSprint ?? sprints.find(({ state }) => state === "active") ?? sprints[0], tasks, projectIndex, days, now),
    ]);
    const names = new Map(people.map(({ _id, name }) => [String(_id), name]));
    const timeMs = addTime(entries, days, taskProjects, projectIndex, filters);
    const velocity = sprints.filter(({ state, totals }) => state === "completed" && totals)
        .map((sprint) => ({ ...sprintLabel(sprint, projectIndex), ...sprint.totals.toJSON?.() ?? sprint.totals }));
    const sprintOptions = chosenSprint && !sprints.some(({ _id }) => String(_id) === String(chosenSprint._id)) ? [chosenSprint, ...sprints] : sprints;
    return {
        filters: { start: filters.start, end: filters.end, timeZone: "UTC", projectId: filters.projectId ?? null },
        summary: { ...summary, undatedCompleted, timeMs },
        trends: [...days.values()],
        projects: [...projectIndex.values()],
        projectOptions: options,
        workload: [...workload.values()].map((row) => ({
            ...row, name: row.assigneeId ? names.get(row.assigneeId) ?? "Former member" : "Unassigned",
        })).sort((a, b) => b.open - a.open || a.name.localeCompare(b.name)),
        velocity, burndown,
        sprintOptions: sprintOptions.map((sprint) => sprintLabel(sprint, projectIndex)),
        notes: reportNotes,
    };
}
