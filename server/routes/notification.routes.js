import express from "express";
import protect from "../middleware/auth.middleware.js";
import { listNotifications, markNotificationsRead, streamNotifications } from "../controllers/notification.controller.js";

const router = express.Router();
router.get("/", protect, listNotifications);
router.patch("/read-all", protect, markNotificationsRead);
router.get("/stream", protect, streamNotifications);
export default router;
