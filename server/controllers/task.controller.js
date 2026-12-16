import mongoose from "mongoose";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { syncProjectTaskStats } from "../utils/syncProjectStats.js";
import { recordActivity } from "../utils/recordActivity.js";
import {
    buildProjectScopeFilter,
    findAccessibleProject,
} from "../utils/workspaceAccess.js";

const ALLOWED_TASK_FIELDS = [
    "title",
    "description",
    "project",
    "assignee",
    "status",
    "priority",
    "dueDate",
];

function pickTaskFields(body = {}) {
    const picked = {};
    for (const field of ALLOWED_TASK_FIELDS) {
        if (body[field] !== undefined) {
            picked[field] = body[field];
        }
    }
    return picked;
}

function handleTaskError(res, error) {
    const statusCode =
        error.status || (error.name === "ValidationError" ? 400 : 500);
    return res.status(statusCode).json({
        success: false,
        message: error.message,
    });
}

function populateTaskQuery(query) {
    return query
        .populate("project", "name status")
        .populate("assignee", "name email avatar");
}

export const createTask = async (req, res) => {
    try {
        const taskData = pickTaskFields(req.body);

        if (
            !taskData.project ||
            !mongoose.Types.ObjectId.isValid(taskData.project)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid project ID is required.",
            });
        }

        if (taskData.assignee === "") {
            taskData.assignee = null;
        } else if (
            taskData.assignee &&
            !mongoose.Types.ObjectId.isValid(taskData.assignee)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignee user ID.",
            });
        }

        const project = await findAccessibleProject(
            taskData.project,
            req.user._id
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found.",
            });
        }

        const task = await Task.create({
            ...taskData,
            owner: req.user._id,
            workspace: project.workspace || null,
        });

        await syncProjectTaskStats(project._id);

        await recordActivity({
            user: req.user._id,
            workspace: project.workspace || null,
            action: "created",
            entityType: "task",
            entityId: task._id,
            entityName: task.title,
            message: `Created task "${task.title}" in ${project.name}`,
        });

        const populatedTask = await populateTaskQuery(Task.findById(task._id));

        res.status(201).json({
            success: true,
            message: "Task created successfully",
            data: populatedTask,
        });
    } catch (error) {
        handleTaskError(res, error);
    }
};

export const getTasks = async (req, res) => {
    try {
        const { project, status, priority, workspaceId } = req.query;
        const projectScope = await buildProjectScopeFilter(
            req.user._id,
            workspaceId
        );
        const accessibleProjects = await Project.find(projectScope).select("_id");
        const accessibleProjectIds = accessibleProjects.map((p) => p._id);

        const filter = {
            $or: [
                { project: { $in: accessibleProjectIds } },
                { owner: req.user._id, project: { $in: accessibleProjectIds } },
            ],
        };

        if (project && project !== "all") {
            if (!mongoose.Types.ObjectId.isValid(project)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid project ID",
                });
            }
            const hasAccess = accessibleProjectIds.some(
                (id) => id.toString() === project
            );
            if (!hasAccess) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    data: [],
                });
            }
            filter.project = project;
            delete filter.$or;
        }

        if (status && status !== "all") {
            filter.status = status;
        }

        if (priority && priority !== "all") {
            filter.priority = priority;
        }

        const tasks = await populateTaskQuery(Task.find(filter)).sort({
            dueDate: 1,
            createdAt: -1,
        });

        res.status(200).json({
            success: true,
            count: tasks.length,
            data: tasks,
        });
    } catch (error) {
        handleTaskError(res, error);
    }
};

export const getTasksByProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID",
            });
        }

        const project = await findAccessibleProject(id, req.user._id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found",
            });
        }

        const tasks = await populateTaskQuery(
            Task.find({
                project: id,
            })
        ).sort({ dueDate: 1, createdAt: -1 });

        res.status(200).json({
            success: true,
            count: tasks.length,
            data: tasks,
        });
    } catch (error) {
        handleTaskError(res, error);
    }
};

export const updateTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID",
            });
        }

        const existingTask = await Task.findById(id);
        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        const accessible = await findAccessibleProject(
            existingTask.project,
            req.user._id
        );
        if (!accessible) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        const updates = pickTaskFields(req.body);

        if (updates.assignee === "") {
            updates.assignee = null;
        } else if (
            updates.assignee &&
            !mongoose.Types.ObjectId.isValid(updates.assignee)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid assignee user ID.",
            });
        }

        if (updates.project !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(updates.project)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid project ID",
                });
            }

            const targetProject = await findAccessibleProject(
                updates.project,
                req.user._id
            );

            if (!targetProject) {
                return res.status(404).json({
                    success: false,
                    message: "Target project not found",
                });
            }
            updates.workspace = targetProject.workspace || null;
        }

        const previousProjectId = existingTask.project.toString();

        const updatedTask = await populateTaskQuery(
            Task.findOneAndUpdate({ _id: id }, updates, {
                returnDocument: "after",
                runValidators: true,
            })
        );

        const newProjectId = updatedTask.project._id
            ? updatedTask.project._id.toString()
            : updatedTask.project.toString();

        await syncProjectTaskStats(newProjectId);
        if (previousProjectId !== newProjectId) {
            await syncProjectTaskStats(previousProjectId);
        }

        await recordActivity({
            user: req.user._id,
            workspace: updatedTask.workspace || null,
            action: updatedTask.status === "Done" ? "completed" : "updated",
            entityType: "task",
            entityId: updatedTask._id,
            entityName: updatedTask.title,
            message:
                updatedTask.status === "Done"
                    ? `Completed task "${updatedTask.title}"`
                    : `Updated task "${updatedTask.title}" (${updatedTask.status})`,
        });

        res.status(200).json({
            success: true,
            message: "Task updated successfully",
            data: updatedTask,
        });
    } catch (error) {
        handleTaskError(res, error);
    }
};

export const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID",
            });
        }

        const existingTask = await Task.findById(id);
        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        const accessible = await findAccessibleProject(
            existingTask.project,
            req.user._id
        );
        if (!accessible) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        const task = await Task.findOneAndDelete({ _id: id });

        await syncProjectTaskStats(task.project);

        await recordActivity({
            user: req.user._id,
            workspace: task.workspace || null,
            action: "deleted",
            entityType: "task",
            entityId: task._id,
            entityName: task.title,
            message: `Deleted task "${task.title}"`,
        });

        res.status(200).json({
            success: true,
            message: "Task deleted successfully",
        });
    } catch (error) {
        handleTaskError(res, error);
    }
};
