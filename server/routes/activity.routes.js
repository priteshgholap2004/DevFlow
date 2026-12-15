import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    getActivities,
    markAllActivitiesRead,
} from "../controllers/activity.controller.js";

const router = express.Router();

router.get("/", protect, getActivities);
router.patch("/read-all", protect, markAllActivitiesRead);

export default router;
