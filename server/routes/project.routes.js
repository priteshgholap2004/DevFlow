import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject,
    setProjectArchive,
    cloneProjectTemplate,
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
router.patch("/:id/archive", protect, setProjectArchive);
router.post("/:id/from-template", protect, cloneProjectTemplate);

export default router;
