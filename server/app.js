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
import { securityHeaders } from "./middleware/security.middleware.js";
import { createRateLimiter } from "./middleware/rateLimit.middleware.js";

export function parseAllowedOrigins(envValue) {
    const raw =
        envValue ||
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173";
    return raw
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
}

export function createApp({
    allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGIN),
    enableRateLimit = process.env.NODE_ENV !== "test",
    authRateLimitMax = 30,
    apiRateLimitMax = 300,
} = {}) {
    const app = express();

    app.disable("x-powered-by");
    app.use(securityHeaders);

    app.use(
        cors({
            origin(origin, callback) {
                if (!origin || allowedOrigins.includes(origin)) {
                    return callback(null, true);
                }
                const err = new Error(`CORS policy blocked origin: ${origin}`);
                err.status = 403;
                return callback(err);
            },
            credentials: true,
        })
    );

    app.use(express.json({ limit: "1mb" }));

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

    app.use("/api/projects", projectRoutes);
    app.use("/api/auth", authRoutes);
    app.use("/api/tasks", taskRoutes);
    app.use("/api/dashboard", dashboardRoutes);
    app.use("/api/workspaces", workspaceRoutes);
    app.use("/api/activities", activityRoutes);
    app.use("/api/analytics", analyticsRoutes);
    app.use("/api/search", searchRoutes);

    app.get("/", (req, res) => {
        res.json({
            success: true,
            message: "DevFlow API is running",
        });
    });

    app.get("/api/health", (req, res) => {
        res.json({
            success: true,
            status: "ok",
            uptime: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
        });
    });

    app.use((req, res) => {
        res.status(404).json({
            success: false,
            message: `Route not found: ${req.method} ${req.originalUrl}`,
        });
    });

    app.use((err, req, res, next) => {
        if (err.status !== 403) {
            console.error(err.stack);
        }
        if (res.headersSent) {
            return next(err);
        }
        res.status(err.status || 500).json({
            success: false,
            message: err.message || "Internal Server Error",
        });
    });

    return app;
}

const app = createApp();

export default app;
