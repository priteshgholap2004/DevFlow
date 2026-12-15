import mongoose from "mongoose";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { recordActivity } from "../utils/recordActivity.js";

const ALLOWED_PROJECT_FIELDS = [
    "name",
    "description",
    "status",
    "dueDate",
    "progress",
    "tasks",
    "members",
    "workspace",
];

function pickProjectFields(body = {}) {
    const updates = {};
    for (const field of ALLOWED_PROJECT_FIELDS) {
        if (body[field] !== undefined) {
            updates[field] = body[field];
        }
    }
    return updates;
}

function handleControllerError(res, error) {
    const statusCode = error.name === "ValidationError" ? 400 : 500;
    return res.status(statusCode).json({
        success: false,
        message: error.message,
    });
}

export const createProject = async (req, res) => {
    try {
        const projectData = pickProjectFields(req.body);
        const project = await Project.create({
            ...projectData,
            owner: req.user._id,
        });

        await recordActivity({
            user: req.user._id,
            workspace: project.workspace || null,
            action: "created",
            entityType: "project",
            entityId: project._id,
            entityName: project.name,
            message: `Created project "${project.name}"`,
        });

        res.status(201).json({
            success: true,
            message: "Project created successfully",
            data: project,
        });
    } catch (error) {
        handleControllerError(res, error);
    }
};

export const getProjects = async (req, res) => {
    try {
        const projects = await Project.find({
            owner: req.user._id,
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: projects.length,
            data: projects,
        });
    } catch (error) {
        handleControllerError(res, error);
    }
};

export const getProjectById = async (req, res) => {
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

        res.status(200).json({
            success: true,
            data: project,
        });
    } catch (error) {
        handleControllerError(res, error);
    }
};

export const updateProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID",
            });
        }

        const updates = pickProjectFields(req.body);

        const project = await Project.findOneAndUpdate(
            {
                _id: id,
                owner: req.user._id,
            },
            updates,
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found",
            });
        }

        await recordActivity({
            user: req.user._id,
            workspace: project.workspace || null,
            action: "updated",
            entityType: "project",
            entityId: project._id,
            entityName: project.name,
            message: `Updated project "${project.name}" (${project.status})`,
        });

        res.status(200).json({
            success: true,
            message: "Project updated successfully",
            data: project,
        });
    } catch (error) {
        handleControllerError(res, error);
    }
};

export const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID",
            });
        }

        const project = await Project.findOneAndDelete({
            _id: id,
            owner: req.user._id,
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found",
            });
        }

        await Task.deleteMany({
            project: id,
            owner: req.user._id,
        });

        await recordActivity({
            user: req.user._id,
            workspace: project.workspace || null,
            action: "deleted",
            entityType: "project",
            entityId: project._id,
            entityName: project.name,
            message: `Deleted project "${project.name}"`,
        });

        res.status(200).json({
            success: true,
            message: "Project deleted successfully",
        });
    } catch (error) {
        handleControllerError(res, error);
    }
};
