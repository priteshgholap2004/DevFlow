import mongoose from "mongoose";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { syncProjectTaskStats } from "../utils/syncProjectStats.js";
import { recordActivity } from "../utils/recordActivity.js";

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
    const statusCode = error.name === "ValidationError" ? 400 : 500;
    return res.status(statusCode).json({
        success: false,
        message: error.message,
    });
}

export const createTask = async (req, res) => {
    try {
        const taskData = pickTaskFields(req.body);

        if (!taskData.project || !mongoose.Types.ObjectId.isValid(taskData.project)) {
            return res.status(400).json({
                success: false,
                message: "Valid project ID is required.",
            });
        }

        const project = await Project.findOne({
            _id: taskData.project,
            owner: req.user._id,
        });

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

        await syncProjectTaskStats(project._id, req.user._id);

        await recordActivity({
            user: req.user._id,
            workspace: project.workspace || null,
            action: "created",
            entityType: "task",
            entityId: task._id,
            entityName: task.title,
            message: `Created task "${task.title}" in ${project.name}`,
        });

        const populatedTask = await Task.findById(task._id).populate(
            "project",
            "name status"
        );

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
        const { project, status, priority } = req.query;
        const filter = { owner: req.user._id };

        if (project && project !== "all") {
            if (!mongoose.Types.ObjectId.isValid(project)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid project ID",
                });
            }
            filter.project = project;
        }

        if (status && status !== "all") {
            filter.status = status;
        }

        if (priority && priority !== "all") {
            filter.priority = priority;
        }

        const tasks = await Task.find(filter)
            .populate("project", "name status")
            .sort({ dueDate: 1, createdAt: -1 });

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

        const project = await Project.findOne({
            _id: id,
            owner: req.user._id,
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found",
            });
        }

        const tasks = await Task.find({
            project: id,
            owner: req.user._id,
        })
            .populate("project", "name status")
            .sort({ dueDate: 1, createdAt: -1 });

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

        const existingTask = await Task.findOne({
            _id: id,
            owner: req.user._id,
        });

        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        const updates = pickTaskFields(req.body);

        if (updates.project !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(updates.project)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid project ID",
                });
            }

            const targetProject = await Project.findOne({
                _id: updates.project,
                owner: req.user._id,
            });

            if (!targetProject) {
                return res.status(404).json({
                    success: false,
                    message: "Target project not found",
                });
            }
        }

        const previousProjectId = existingTask.project.toString();

        const updatedTask = await Task.findOneAndUpdate(
            { _id: id, owner: req.user._id },
            updates,
            {
                returnDocument: "after",
                runValidators: true,
            }
        ).populate("project", "name status");

        const newProjectId = updatedTask.project._id
            ? updatedTask.project._id.toString()
            : updatedTask.project.toString();

        await syncProjectTaskStats(newProjectId, req.user._id);
        if (previousProjectId !== newProjectId) {
            await syncProjectTaskStats(previousProjectId, req.user._id);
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

        const task = await Task.findOneAndDelete({
            _id: id,
            owner: req.user._id,
        });

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        await syncProjectTaskStats(task.project, req.user._id);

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
