import Sprint from "../models/Sprint.js";
import Task from "../models/Task.js";
import { developerId, developerPage, requireDeveloperProject, writeDeveloperProject } from "../utils/developerProject.js";
import { httpError, validateFields } from "../utils/httpError.js";
import { historyWith } from "../utils/taskStructure.js";
import { canManage, requireManager, sameId } from "../utils/workspaceAccess.js";
import { canEditTask, taskEvent } from "./task.controller.js";
import { requireSprint, sprintLimit } from "./sprint.controller.js";
import { sprintDelta } from "../utils/sprintReporting.js";

export const listWork = async (req, res) => {
    const access = await requireDeveloperProject(req);
    const { view = "backlog", status = "all", sprintId } = req.query;
    if (!["backlog", "issues", "sprint"].includes(view) || !["all", "open", "done"].includes(status)) {
        throw httpError(400, "Invalid work filter.");
    }
    const page = developerPage(req.query.page);
    const project = access.project._id;
    let filter;
    if (view === "sprint") {
        const sprint = await requireSprint(project, sprintId);
        filter = { sprint: sprint._id };
    } else if (view === "issues") {
        filter = { kind: "bug" };
    } else {
        filter = { sprint: null, status: { $ne: "Done" } };
    }
    if (view === "backlog" && status === "done") throw httpError(400, "The backlog holds open tasks.");
    if (status !== "all") filter.status = status === "done" ? "Done" : { $ne: "Done" };
    const tasks = await Task.find({ project, ...filter }).select("_id title kind status priority dueDate storyPoints sprint owner assignee")
        .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 25).limit(26);
    const items = tasks.slice(0, 25);
    const sprints = await Sprint.find({ project, _id: { $in: items.map(({ sprint }) => sprint).filter(Boolean) } }).select("name state");
    const byId = new Map(sprints.map((sprint) => [String(sprint._id), sprint]));
    const writable = !access.project.archivedAt && !access.workspace?.archivedAt;
    res.json({ success: true, hasMore: tasks.length > 25, data: items.map((task) => {
        const sprint = byId.get(String(task.sprint));
        return {
            _id: task._id, title: task.title, kind: task.kind ?? "task", status: task.status,
            priority: task.priority, dueDate: task.dueDate, storyPoints: task.storyPoints ?? null,
            sprint: sprint ? { _id: sprint._id, name: sprint.name, state: sprint.state } : null,
            canEstimate: writable && sprint?.state !== "completed" && canEditTask(task, access, req.user._id),
            canSchedule: writable && sprint?.state !== "completed" && canManage(access.role),
        };
    }) });
};

export const planWork = async (req, res) => {
    validateFields(req.body, {});
    const { sprintId, storyPoints } = req.body;
    const taskId = developerId(req.params.taskId, "task");
    if (sprintId !== undefined && sprintId !== null) developerId(sprintId, "sprint");
    if (storyPoints !== undefined && storyPoints !== null && (!Number.isInteger(storyPoints) || storyPoints < 0 || storyPoints > 100)) {
        throw httpError(400, "Story points must be a whole number from 0 to 100.");
    }
    if (storyPoints === undefined && sprintId === undefined) throw httpError(400, "Provide story points or a sprint.");
    const data = await writeDeveloperProject(req, async (access) => {
        const { project, role } = access;
        const task = await Task.findOne({ _id: taskId, project: project._id }).select("_id title owner assignee status sprint storyPoints history");
        if (!task) throw httpError(404, "Task not found.");
        if (sprintId !== undefined) requireManager(role);
        if (storyPoints !== undefined && !canEditTask(task, access, req.user._id)) {
            throw httpError(403, "Members can estimate tasks they created or are assigned to.");
        }
        const currentSprint = task.sprint ? await requireSprint(project._id, task.sprint) : null;
        if (currentSprint?.state === "completed") throw httpError(409, "Completed sprint work is read-only for planning. Reopen the task to return it to the backlog.");
        const changes = {};
        const details = [];
        if (storyPoints !== undefined && storyPoints !== (task.storyPoints ?? null)) {
            changes.storyPoints = storyPoints;
            details.push(storyPoints === null ? "Estimate cleared" : `Estimated at ${storyPoints} points`);
        }
        if (sprintId !== undefined && !sameId(sprintId, task.sprint)) {
            const target = sprintId === null ? null : await requireSprint(project._id, sprintId);
            if (target?.state === "completed") throw httpError(409, "Completed sprints cannot accept tasks.");
            if (target && await Task.countDocuments({ project: project._id, sprint: target._id }) >= sprintLimit) {
                throw httpError(409, "This sprint already has 200 tasks.");
            }
            changes.sprint = target?._id ?? null;
            details.push(target ? `Scheduled in ${target.name}` : "Returned to backlog");
        }
        if (!details.length) return { _id: task._id, storyPoints: task.storyPoints ?? null, sprint: task.sprint ?? null };
        const updated = await Task.findOneAndUpdate({ _id: task._id }, {
            ...changes, history: historyWith(task, req.user._id, "planning updated", details.join(". ")),
        }, { returnDocument: "after", runValidators: true });
        await taskEvent(req.user._id, access, updated, "planned", await sprintDelta(project._id, task, updated));
        return { _id: updated._id, storyPoints: updated.storyPoints ?? null, sprint: updated.sprint ?? null };
    });
    res.json({ success: true, data });
};
