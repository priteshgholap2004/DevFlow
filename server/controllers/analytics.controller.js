import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";
import { buildAnalyticsReport } from "../utils/analyticsReport.js";
import { buildReportCsv, buildReportPdf } from "../utils/analyticsExport.js";
import { withProjectStats } from "../utils/syncProjectStats.js";
import { httpError, sendError } from "../utils/httpError.js";
import { dayKey, weeklyVelocity } from "../utils/dates.js";

export const getAnalytics = async (req, res) => {
    try {
        const { workspaceId } = req.query;
        const projectFilter = await buildProjectScopeFilter(
            req.user._id,
            workspaceId
        );

        const projectDocs = await Project.find(projectFilter);
        const projectIds = projectDocs.map((p) => p._id);
        const tasks = await Task.find({ project: { $in: projectIds } });

        const projects = (await withProjectStats(projectDocs, tasks)).sort(
            (a, b) => b.progress - a.progress
        );
        const totalProjects = projects.length;
        const activeProjects = projects.filter(
            (p) => p.status === "Active"
        ).length;
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter((t) => t.status === "Done").length;
        const completionRate =
            totalTasks === 0
                ? 0
                : Math.round((completedTasks / totalTasks) * 100);

        const today = dayKey(new Date());
        const overdueTasks = tasks.filter(
            (t) =>
                t.status !== "Done" && t.dueDate && dayKey(t.dueDate) < today
        ).length;

        const projectStatusBreakdown = {
            Active: projects.filter((p) => p.status === "Active").length,
            Review: projects.filter((p) => p.status === "Review").length,
            Completed: projects.filter((p) => p.status === "Completed").length,
        };

        const taskStatusBreakdown = {
            Todo: tasks.filter((t) => t.status === "Todo").length,
            "In Progress": tasks.filter((t) => t.status === "In Progress")
                .length,
            Review: tasks.filter((t) => t.status === "Review").length,
            Done: completedTasks,
        };

        const taskPriorityBreakdown = {
            high: tasks.filter((t) => t.priority === "high").length,
            medium: tasks.filter((t) => t.priority === "medium").length,
            low: tasks.filter((t) => t.priority === "low").length,
        };

        const days = weeklyVelocity(tasks, today);

        const projectProgress = projects.slice(0, 6).map((p) => ({
            _id: p._id,
            name: p.name,
            progress: p.progress,
            tasks: p.tasks,
            status: p.status,
        }));

        res.status(200).json({
            success: true,
            data: {
                summary: {
                    totalProjects,
                    activeProjects,
                    totalTasks,
                    completedTasks,
                    completionRate,
                    overdueTasks,
                },
                projectStatusBreakdown,
                taskStatusBreakdown,
                taskPriorityBreakdown,
                velocity: days,
                projectProgress,
            },
        });
    } catch (error) {
        sendError(res, error);
    }
};

export const getAnalyticsReport = async (req, res) => {
    try {
        const report = await buildAnalyticsReport(req.user._id, req.query);
        res.status(200).json({
            success: true,
            data: report,
        });
    } catch (error) {
        sendError(res, error);
    }
};

export const exportAnalyticsReport = async (req, res) => {
    try {
        const format = String(req.query.format || "csv").toLowerCase();
        if (format !== "csv" && format !== "pdf") {
            throw httpError(400, "Export format must be csv or pdf.");
        }

        const report = await buildAnalyticsReport(req.user._id, req.query);
        const filename = `devflow-report-${report.filters.start}-to-${report.filters.end}.${format}`;

        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${filename}"`
        );

        if (format === "csv") {
            const csv = buildReportCsv(report);
            res.setHeader("Content-Type", "text/csv; charset=utf-8");
            return res.status(200).send(csv);
        }

        const pdfBuffer = await buildReportPdf(report);
        res.setHeader("Content-Type", "application/pdf");
        return res.status(200).send(pdfBuffer);
    } catch (error) {
        sendError(res, error);
    }
};
