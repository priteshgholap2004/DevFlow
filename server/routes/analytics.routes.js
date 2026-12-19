import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    exportAnalyticsReport,
    getAnalytics,
    getAnalyticsReport,
} from "../controllers/analytics.controller.js";

const router = express.Router();

router.get("/", protect, getAnalytics);
router.get("/report", protect, getAnalyticsReport);
router.get("/report/export", protect, exportAnalyticsReport);

export default router;
