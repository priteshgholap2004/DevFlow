import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";

function formatDayKey(date) {
    return date.toISOString().split("T")[0];
}

export const getAnalytics = async (req, res) => {
    try {
        const { workspaceId } = req.query;
        const projectFilter = await buildProjectScopeFilter(
            req.user._id,
            workspaceId
        );

        const projects = await Project.find(projectFilter).sort({
            progress: -1,
        });
        const projectIds = projects.map((p) => p._id);
        const tasks = await Task.find({ project: { $in: projectIds } });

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

        const now = new Date();
        const overdueTasks = tasks.filter(
            (t) =>
                t.status !== "Done" && t.dueDate && new Date(t.dueDate) < now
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

        const days = [];
        for (let i = 6; i >= 0; i -= 1) {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() - i);
            const key = formatDayKey(d);
            days.push({
                date: key,
                label: d.toLocaleDateString("en-US", { weekday: "short" }),
                created: 0,
                completed: 0,
            });
        }

        const dayMap = new Map(days.map((d) => [d.date, d]));

        for (const task of tasks) {
            if (task.createdAt) {
                const createdKey = formatDayKey(new Date(task.createdAt));
                if (dayMap.has(createdKey)) {
                    dayMap.get(createdKey).created += 1;
                }
            }
            if (task.status === "Done" && task.updatedAt) {
                const updatedKey = formatDayKey(new Date(task.updatedAt));
                if (dayMap.has(updatedKey)) {
                    dayMap.get(updatedKey).completed += 1;
                }
            }
        }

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
        const statusCode = error.status || 500;
        res.status(statusCode).json({
            success: false,
            message: error.message,
        });
    }
};
