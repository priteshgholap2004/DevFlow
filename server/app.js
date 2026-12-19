import express from "express";
import cors from "cors";
import projectRoutes from "./routes/project.routes.js";
import authRoutes from "./routes/auth.routes.js";
import taskRoutes from "./routes/task.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import workspaceRoutes from "./routes/workspace.routes.js";
import activityRoutes from "./routes/activity.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import searchRoutes from "./routes/search.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import calendarRoutes from "./routes/calendar.routes.js";
import developerRoutes from "./routes/developer.routes.js";
import githubRoutes from "./routes/github.routes.js";
import { githubWebhook } from "./controllers/githubWebhook.controller.js";
import { createGitHubProvider } from "./utils/githubProvider.js";
import { securityHeaders } from "./middleware/security.middleware.js";
import { createRateLimiter } from "./middleware/rateLimit.middleware.js";

import { parseAllowedOrigins } from "./config/runtime.js";
import { sendError } from "./utils/httpError.js";

export { parseAllowedOrigins };

export function createApp({
    allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGIN),
    enableRateLimit = process.env.NODE_ENV !== "test",
    isReady = () => true,
    demo = false,
    sendMail,
    invitationOrigin,
    notificationPollMs = 3000,
    calendarNow = () => new Date(),
    gitHub,
    gitHubProvider = createGitHubProvider(),
    trustProxy = false,
    authRateLimitMax = 30,
    apiRateLimitMax = 300,
} = {}) {
    const app = express();

    app.set("trust proxy", trustProxy);
    app.disable("x-powered-by");
    app.locals.sendMail = sendMail;
    app.locals.invitationOrigin = invitationOrigin;
    app.locals.notificationPollMs = notificationPollMs;
    app.locals.calendarNow = calendarNow;
    app.locals.gitHub = gitHub;
    app.locals.gitHubProvider = gitHubProvider;
    app.use(securityHeaders);

    app.use(
        cors({
            origin(origin, callback) {
                if (!origin || allowedOrigins.includes(origin)) {
                    return callback(null, true);
                }
                const err = new Error("Origin is not allowed.");
                err.status = 403;
                return callback(err);
            },
            credentials: true,
        })
    );

    const apiLimiter = createRateLimiter({
        windowMs: 15 * 60 * 1000,
        max: apiRateLimitMax,
        skip: () => !enableRateLimit,
    });

    const authLimiter = createRateLimiter({
        windowMs: 15 * 60 * 1000,
        max: authRateLimitMax,
        message: "Too many authentication attempts, please try again later.",
        skip: () => !enableRateLimit,
    });

    app.use("/api", apiLimiter);
    app.use("/api/auth/login", authLimiter);
    app.use("/api/auth/register", authLimiter);
    app.use("/api/auth/password", authLimiter);
    app.use("/api/auth/email", authLimiter);
    app.use("/api/auth/account", authLimiter);
    app.use("/api/auth", (req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    });

    app.use("/api", (req, res, next) => {
        if (req.path === "/health" || isReady()) return next();
        return res.status(503).json({ success: false, message: "Service temporarily unavailable." });
    });

    app.post("/api/github/webhook", express.raw({ type: "application/json", inflate: false, limit: "2mb" }), githubWebhook);
    app.use(express.json({ limit: "1mb" }));
    app.use("/api/github", githubRoutes);
    app.use("/api/projects", projectRoutes);
    app.use("/api/projects", developerRoutes);
    app.use("/api/auth", authRoutes);
    app.use("/api/tasks", taskRoutes);
    app.use("/api/dashboard", dashboardRoutes);
    app.use("/api/workspaces", workspaceRoutes);
    app.use("/api/activities", activityRoutes);
    app.use("/api/analytics", analyticsRoutes);
    app.use("/api/search", searchRoutes);
    app.use("/api/ai", aiRoutes);
    app.use("/api/notifications", notificationRoutes);
    app.use("/api/calendar", calendarRoutes);

    app.get("/", (req, res) => {
        res.json({
            success: true,
            message: "DevFlow API is running",
        });
    });

    app.get("/api/health", (req, res) => {
        const ready = isReady();
        res.status(ready ? 200 : 503).json({
            success: ready,
            status: ready ? "ok" : "unavailable",
            demo: ready && demo,
            uptime: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
        });
    });

    app.use((req, res) => {
        res.status(404).json({
            success: false,
            message: "Route not found.",
        });
    });

    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        if (!err.status || err.status >= 500) console.error("API request failed.");
        return sendError(res, err);
    });

    return app;
}
