import mongoose from "mongoose";
import Task from "../models/Task.js";
import { dayKey } from "../utils/dates.js";
import { httpError, sendError } from "../utils/httpError.js";
import { findAccessibleProject } from "../utils/workspaceAccess.js";
import {
    getAiStatus,
    invokeAiProvider,
    sanitizeDraftTasks,
} from "../utils/aiProvider.js";

function requireConsent(body = {}) {
    if (body.consent !== true) {
        throw httpError(
            400,
            "Explicit consent is required before sending project data to the AI provider."
        );
    }
}

function validatePrompt(rawPrompt) {
    const prompt = typeof rawPrompt === "string" ? rawPrompt.trim() : "";
    if (!prompt) {
        throw httpError(400, "Please enter a prompt.");
    }
    if (prompt.length > 1000) {
        throw httpError(400, "Prompt must be 1000 characters or fewer.");
    }
    return prompt;
}

async function resolveProject(projectId, userId) {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw httpError(400, "Invalid project ID.");
    }
    const project = await findAccessibleProject(projectId, userId);
    if (!project) {
        throw httpError(404, "Project not found.");
    }
    return project;
}

export const getAiStatusController = (req, res) => {
    res.status(200).json({
        success: true,
        data: getAiStatus(),
    });
};

export const draftProjectTasks = async (req, res) => {
    try {
        requireConsent(req.body);
        const prompt = validatePrompt(req.body.prompt);
        const project = await resolveProject(req.params.id, req.user._id);

        const raw = await invokeAiProvider("draft_tasks", {
            projectName: project.name,
            projectDescription: project.description,
            projectStatus: project.status,
            prompt,
        });

        const drafts = sanitizeDraftTasks(raw?.drafts);
        res.status(200).json({
            success: true,
            data: { drafts, requiresReview: true },
        });
    } catch (error) {
        sendError(res, error);
    }
};

export const summarizeProject = async (req, res) => {
    try {
        requireConsent(req.body);
        const project = await resolveProject(req.params.id, req.user._id);

        const tasks = await Task.find({ project: project._id }).select(
            "title status priority dueDate"
        );
        const today = dayKey(new Date());
        const doneCount = tasks.filter((t) => t.status === "Done").length;
        const overdueTasks = tasks
            .filter(
                (t) =>
                    t.status !== "Done" && t.dueDate && dayKey(t.dueDate) < today
            )
            .slice(0, 10)
            .map((t) => ({
                title: t.title,
                priority: t.priority,
                dueDate: dayKey(t.dueDate),
            }));

        const raw = await invokeAiProvider("project_summary", {
            projectName: project.name,
            projectStatus: project.status,
            totalTasks: tasks.length,
            completedTasks: doneCount,
            overdueTasks,
        });

        const summary =
            typeof raw?.summary === "string"
                ? raw.summary.trim().slice(0, 2000)
                : "";
        const insights = Array.isArray(raw?.insights)
            ? raw.insights
                  .filter((item) => typeof item === "string" && item.trim())
                  .slice(0, 6)
                  .map((item) => item.trim().slice(0, 240))
            : [];

        res.status(200).json({
            success: true,
            data: { summary, insights },
        });
    } catch (error) {
        sendError(res, error);
    }
};

export const draftProjectDoc = async (req, res) => {
    try {
        requireConsent(req.body);
        const prompt = validatePrompt(req.body.prompt);
        const project = await resolveProject(req.params.id, req.user._id);

        const raw = await invokeAiProvider("doc_draft", {
            projectName: project.name,
            projectDescription: project.description,
            prompt,
        });

        const markdown =
            typeof raw?.markdown === "string"
                ? raw.markdown.trim().slice(0, 6000)
                : "";

        res.status(200).json({
            success: true,
            data: { markdown },
        });
    } catch (error) {
        sendError(res, error);
    }
};
