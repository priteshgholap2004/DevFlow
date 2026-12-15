import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    createTask,
    getTasks,
    updateTask,
    deleteTask,
} from "../controllers/task.controller.js";

const router = express.Router();

router
    .route("/")
    .get(protect, getTasks)
    .post(protect, createTask);

router
    .route("/:id")
    .put(protect, updateTask)
    .delete(protect, deleteTask);

export default router;
