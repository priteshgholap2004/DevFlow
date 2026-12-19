import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    createTask,
    getTasks,
    updateTask,
    deleteTask,
    moveTask,
    bulkUpdateTasks,
} from "../controllers/task.controller.js";

import { addComment, deleteAttachment, deleteComment, downloadAttachment, getTaskDetail, saveChecklist, uploadAttachment } from "../controllers/taskCollaboration.controller.js";

const router = express.Router();

router
    .route("/")
    .get(protect, getTasks)
    .post(protect, createTask);

router.patch("/bulk", protect, bulkUpdateTasks);
router.patch("/:id/position", protect, moveTask);
router.put("/:id/checklist", protect, saveChecklist);
router.post("/:id/comments", protect, addComment);
router.delete("/:id/comments/:commentId", protect, deleteComment);
router.post("/:id/attachments", protect, uploadAttachment);
router.get("/:id/attachments/:attachmentId", protect, downloadAttachment);
router.delete("/:id/attachments/:attachmentId", protect, deleteAttachment);

router
    .route("/:id")
    .get(protect, getTaskDetail)
    .put(protect, updateTask)
    .delete(protect, deleteTask);

export default router;
