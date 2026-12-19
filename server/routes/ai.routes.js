import express from "express";
import protect from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";
import {
    draftProjectDoc,
    draftProjectTasks,
    getAiStatusController,
    summarizeProject,
} from "../controllers/ai.controller.js";

const router = express.Router();

const aiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Too many AI requests. Please try again later.",
    skip: () => process.env.NODE_ENV === "test",
});

router.get("/status", protect, getAiStatusController);
router.post("/projects/:id/draft-tasks", protect, aiLimiter, draftProjectTasks);
router.post("/projects/:id/summary", protect, aiLimiter, summarizeProject);
router.post("/projects/:id/doc-draft", protect, aiLimiter, draftProjectDoc);

export default router;
