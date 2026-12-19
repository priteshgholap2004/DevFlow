import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { dayKey, offsetDay, validateDueDate, zonedClock } from "../utils/dates.js";
import { calendarPreferences, reminderOptions } from "../utils/calendarReminders.js";
import { httpError } from "../utils/httpError.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";

const taskLimit = 300;
const projectLimit = 100;

function parseDay(value) {
    if (typeof value !== "string" || value.length !== 10) throw httpError(400, "Choose calendar dates in YYYY-MM-DD format.");
    validateDueDate(value);
    return new Date(value);
}

export const listCalendar = async (req, res) => {
    const { start, end, workspaceId, status = "all", view = "schedule", page = "1" } = req.query;
    const from = parseDay(start);
    const through = parseDay(end);
    if (through < from || through - from >= 62 * 86_400_000 || end >= "9999-12-31") throw httpError(400, "Choose a range of up to 62 days.");
    if (!["all", "open", "completed", "overdue"].includes(status)) throw httpError(400, "Invalid calendar status.");
    if (!["schedule", "timeline"].includes(view) || (view === "timeline" && status !== "all")) throw httpError(400, "Invalid calendar view.");
    if (typeof page !== "string" || !/^[1-9]\d{0,3}$/.test(page)) throw httpError(400, "Invalid calendar page.");
    const preferences = calendarPreferences(req.user);
    const { day: today } = zonedClock(req.app.locals.calendarNow(), preferences.timeZone);
    const includeDone = status === "all" || status === "completed";
    const includeOpen = status !== "completed";
    const scope = await buildProjectScopeFilter(req.user._id, workspaceId);
    const projects = view === "timeline" ? [] : await Project.find(scope).select("_id name");
    const names = new Map(projects.map(({ _id, name }) => [String(_id), name]));
    const to = new Date(offsetDay(end, 1));
    const dateRange = { $gte: from, $lt: to };
    const overdue = status === "overdue";
    const overdueBefore = new Date(today);
    const deadline = { dueDate: dateRange, ...(status === "all" ? {} : { status: includeOpen ? { $ne: "Completed" } : "Completed" }) };
    const milestone = { milestones: { $elemMatch: {
        dueDate: dateRange, ...(status === "all" ? {} : { done: includeOpen ? { $ne: true } : true }),
    } } };
    const [tasks, scheduled] = await Promise.all([
        view === "timeline" ? [] : Task.find({
            project: { $in: projects.map(({ _id }) => _id) },
            dueDate: overdue ? { $lt: overdueBefore } : dateRange,
            ...(status === "all" ? {} : { status: includeOpen ? { $ne: "Done" } : "Done" }),
        }).select("_id title project status dueDate")
            .sort({ dueDate: overdue ? -1 : 1, _id: 1 }).skip((Number(page) - 1) * taskLimit).limit(taskLimit + 1),
        overdue ? [] : Project.find({ $and: [scope, { $or: [
            deadline,
            milestone,
            ...(view === "timeline" ? [{ dueDate: { $gte: from }, startDate: { $lt: to } }] : []),
        ] }] }).select("_id name startDate dueDate status milestones")
            .sort({ dueDate: 1, _id: 1 }).skip((Number(page) - 1) * projectLimit).limit(projectLimit + 1),
    ]);

    res.json({ success: true, data: {
        today, preferences, hasMore: tasks.length > taskLimit || scheduled.length > projectLimit,
        tasks: tasks.slice(0, taskLimit).map(({ _id, title, project, status: taskStatus, dueDate }) => ({
            _id, title, project, projectName: names.get(String(project)), status: taskStatus, dueDay: dayKey(dueDate),
        })),
        projects: scheduled.slice(0, projectLimit).map(({ _id, name, startDate, dueDate, status: projectStatus, milestones }) => ({
            _id, name, status: projectStatus, startDay: startDate ? dayKey(startDate) : null, dueDay: dayKey(dueDate),
            milestones: (milestones ?? []).filter(({ dueDate: date, done }) => {
                const instant = new Date(date);
                return instant >= from && instant < to && (done ? includeDone : includeOpen);
            }).map(({ title, dueDate: date, done }) => ({ title, dueDay: dayKey(date), done })),
        })),
    } });
};

export const updateCalendarPreferences = async (req, res) => {
    const { timeZone, reminderDays } = req.body ?? {};
    if (typeof timeZone !== "string" || !/^[a-z][a-z\d_+/-]{0,79}$/i.test(timeZone) || !reminderOptions.includes(reminderDays)) {
        throw httpError(400, "Choose a valid time zone and reminder schedule.");
    }
    let canonical;
    try {
        canonical = new Intl.DateTimeFormat("en", { timeZone }).resolvedOptions().timeZone;
    } catch {
        throw httpError(400, "Choose a valid IANA time zone.");
    }
    const calendar = { timeZone: canonical, reminderDays };
    const user = await User.findOneAndUpdate({ _id: req.user._id, deletedAt: null }, { calendar }, { returnDocument: "after" });
    if (!user) throw httpError(401, "Sign in again to continue.");
    res.json({ success: true, data: calendar });
};
