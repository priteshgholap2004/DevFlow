import Sprint from "../models/Sprint.js";
import Task from "../models/Task.js";
import { cleanText } from "../utils/advancedFields.js";
import { validateDueDate } from "../utils/dates.js";
import { developerEvent, developerId, developerPage, requireDeveloperProject, writeDeveloperProject } from "../utils/developerProject.js";
import { httpError } from "../utils/httpError.js";
import { historyWith } from "../utils/taskStructure.js";
import { requireManager } from "../utils/workspaceAccess.js";
import { canCascade } from "../utils/writeConsistency.js";
import { remainingPoints } from "../utils/sprintReporting.js";

export const sprintLimit = 200;

function sprintFields(body) {
    const { name, goal = "", startDate, endDate } = body ?? {};
    for (const day of [startDate, endDate]) {
        if (typeof day !== "string" || day.length !== 10) throw httpError(400, "Choose sprint dates in YYYY-MM-DD format.");
        validateDueDate(day);
    }
    if (endDate < startDate) throw httpError(400, "Sprint end must be on or after its start date.");
    return { name: cleanText(name, 120, "sprint name"), goal: cleanText(goal, 800, "sprint goal", { empty: true }), startDate, endDate };
}

export async function requireSprint(project, id) {
    const sprint = await Sprint.findOne({ _id: developerId(id, "sprint"), project });
    if (!sprint) throw httpError(404, "Sprint not found.");
    return sprint;
}

function sprintTotals(tasks) {
    const done = tasks.filter(({ status }) => status === "Done");
    const points = (items) => items.reduce((total, { storyPoints }) => total + (storyPoints ?? 0), 0);
    return {
        taskCount: tasks.length, completedCount: done.length,
        committedPoints: points(tasks), completedPoints: points(done),
    };
}

export const listSprints = async (req, res) => {
    const { project } = await requireDeveloperProject(req);
    const { state = "open" } = req.query;
    if (!["open", "completed"].includes(state)) throw httpError(400, "Invalid sprint filter.");
    const limit = state === "open" ? 50 : 20;
    const page = developerPage(req.query.page);
    const sprints = await Sprint.find({ project: project._id, state: state === "open" ? { $in: ["planned", "active"] } : "completed" })
        .sort({ startDate: -1, _id: -1 }).skip((page - 1) * limit).limit(limit + 1);
    res.json({ success: true, data: sprints.slice(0, limit), hasMore: sprints.length > limit });
};

export const getSprint = async (req, res) => {
    const { project } = await requireDeveloperProject(req);
    const sprint = await requireSprint(project._id, req.params.sprintId);
    const tasks = sprint.state === "completed" ? [] : await Task.find({ project: project._id, sprint: sprint._id }).select("storyPoints status");
    const record = sprint.toJSON?.() ?? sprint;
    const data = { ...record, totals: sprint.totals ?? sprintTotals(tasks) };
    res.json({ success: true, data });
};

export const createSprint = async (req, res) => {
    const fields = sprintFields(req.body);
    const data = await writeDeveloperProject(req, async ({ project, role }) => {
        requireManager(role);
        if (await Sprint.countDocuments({ project: project._id, state: { $in: ["planned", "active"] } }) >= 50) {
            throw httpError(409, "Complete or delete a sprint before adding another.");
        }
        const sprint = await Sprint.create({ ...fields, project: project._id, state: "planned" });
        await developerEvent(req.user._id, project, sprint, "sprint", "created");
        return sprint;
    });
    res.status(201).json({ success: true, data });
};

export const updateSprint = async (req, res) => {
    const fields = sprintFields(req.body);
    const data = await writeDeveloperProject(req, async ({ project, role }) => {
        requireManager(role);
        const sprint = await requireSprint(project._id, req.params.sprintId);
        if (sprint.state === "completed") throw httpError(409, "Completed sprints are read-only.");
        const saved = await Sprint.findOneAndUpdate({ _id: sprint._id }, fields, { returnDocument: "after" });
        await developerEvent(req.user._id, project, saved, "sprint", "updated");
        return saved;
    });
    res.json({ success: true, data });
};

export const transitionSprint = async (req, res) => {
    const { state } = req.body ?? {};
    if (!["active", "completed"].includes(state)) throw httpError(400, "Choose start or complete.");
    const data = await writeDeveloperProject(req, async ({ project, role }) => {
        requireManager(role);
        const sprint = await requireSprint(project._id, req.params.sprintId);
        if (sprint.state === state) return sprint;
        if (state === "active") {
            if (sprint.state !== "planned") throw httpError(409, "Only planned sprints can start.");
            if (await Sprint.findOne({ project: project._id, state: "active" })) {
                throw httpError(409, "Complete the active sprint first.");
            }
        } else if (sprint.state !== "active") throw httpError(409, "Only active sprints can complete.");
        const changes = { state };
        if (state === "active") {
            const tasks = await Task.find({ project: project._id, sprint: sprint._id }).select("storyPoints status");
            changes.reportingStartedAt = new Date();
            changes.startingRemainingPoints = tasks.reduce((points, task) => points + remainingPoints(task), 0);
        } else {
            const tasks = await Task.find({ project: project._id, sprint: sprint._id }).select("_id status storyPoints history");
            const unfinished = tasks.filter(({ status }) => status !== "Done");
            if (unfinished.length && !canCascade()) throw httpError(409, "Move unfinished tasks to the backlog first or use a MongoDB replica set.");
            changes.completedAt = new Date();
            changes.totals = sprintTotals(tasks);
            for (const task of unfinished) {
                await Task.findOneAndUpdate({ _id: task._id }, {
                    sprint: null, history: historyWith(task, req.user._id, "planning updated", `Returned to backlog from ${sprint.name}`),
                });
            }
        }
        const saved = await Sprint.findOneAndUpdate({ _id: sprint._id }, changes, { returnDocument: "after" });
        await developerEvent(req.user._id, project, saved, "sprint", state === "active" ? "started" : "completed");
        return saved;
    });
    res.json({ success: true, data });
};

export const deleteSprint = async (req, res) => {
    await writeDeveloperProject(req, async ({ project, role }) => {
        requireManager(role);
        const sprint = await requireSprint(project._id, req.params.sprintId);
        if (sprint.state !== "planned" || await Task.countDocuments({ project: project._id, sprint: sprint._id })) {
            throw httpError(409, "Only empty planned sprints can be deleted.");
        }
        await Sprint.findOneAndDelete({ _id: sprint._id });
        await developerEvent(req.user._id, project, sprint, "sprint", "deleted");
    });
    res.json({ success: true });
};
