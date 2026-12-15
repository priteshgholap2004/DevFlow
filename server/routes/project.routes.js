import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject,
} from "../controllers/project.controller.js";
import { getTasksByProject } from "../controllers/task.controller.js";

const router = express.Router();

router
    .route("/")
    .post(protect, createProject)
    .get(protect, getProjects);

router
    .route("/:id")
    .get(protect, getProjectById)
    .put(protect, updateProject)
    .delete(protect, deleteProject);

router.get("/:id/tasks", protect, getTasksByProject);

export default router;
