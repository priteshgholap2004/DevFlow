import Activity from "../models/Activity.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";

function formatDayKey(date) {
    return date.toISOString().split("T")[0];
}

export const getDashboardSummary = async (req, res) => {
    try {
        const ownerId = req.user._id;
        const requestedWorkspaceId = req.query.workspaceId;

        const projectFilter = await buildProjectScopeFilter(
            ownerId,
            requestedWorkspaceId
        );
        const projects = await Project.find(projectFilter).sort({
            createdAt: -1,
        });
        const projectIds = projects.map((p) => p._id);

        const [tasks, workspaces, activityDocs] = await Promise.all([
            Task.find({ project: { $in: projectIds } })
                .populate("project", "name")
                .populate("assignee", "name avatar")
                .sort({ dueDate: 1, createdAt: -1 }),
            Workspace.find({
                $or: [{ owner: ownerId }, { "members.user": ownerId }],
            })
                .populate("members.user", "name email avatar")
                .sort({ createdAt: 1 }),
            Activity.find(
                requestedWorkspaceId
                    ? {
                          $or: [
                              { workspace: requestedWorkspaceId },
                              { user: ownerId, workspace: null },
                          ],
                      }
                    : { user: ownerId }
            )
                .populate("user", "name avatar")
                .sort({ createdAt: -1 })
                .limit(6),
        ]);

        const activeProjects = projects.filter(
            (project) => project.status === "Active"
        ).length;
        const completedProjects = projects.filter(
            (project) => project.status === "Completed"
        ).length;

        const pendingTasks = tasks.filter((task) => task.status !== "Done");
        const completedTasks = tasks.filter((task) => task.status === "Done");
        const highPriorityPending = pendingTasks.filter(
            (task) => task.priority === "high"
        ).length;

        const now = new Date();
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        const nextWeek = new Date(startOfToday);
        nextWeek.setDate(nextWeek.getDate() + 7);

        const overdueTasksList = pendingTasks.filter(
            (task) => task.dueDate && new Date(task.dueDate) < startOfToday
        );
        const upcomingDeadlinesList = pendingTasks.filter(
            (task) => task.dueDate && new Date(task.dueDate) <= nextWeek
        );

        const formatTaskSummary = (task) => ({
            _id: task._id,
            title: task.title,
            dueDate: task.dueDate,
            priority: task.priority,
            status: task.status,
            projectName: task.project?.name || "Project",
            projectId: task.project?._id || null,
            assignee: task.assignee || null,
            isOverdue: Boolean(
                task.status !== "Done" &&
                    task.dueDate &&
                    new Date(task.dueDate) < startOfToday
            ),
        });

        const todayTasks = pendingTasks.slice(0, 5).map(formatTaskSummary);
        const upcomingDeadlines = pendingTasks
            .filter((task) => task.dueDate)
            .slice(0, 6)
            .map(formatTaskSummary);

        const activeWorkspace =
            workspaces.find(
                (w) =>
                    requestedWorkspaceId &&
                    w._id.toString() === requestedWorkspaceId
            ) ||
            workspaces[0] ||
            null;

        const workspaceMembers = activeWorkspace
            ? activeWorkspace.members
                  .filter((m) => m.user)
                  .map((m) => ({
                      _id: m.user._id,
                      name: m.user.name,
                      email: m.user.email,
                      avatar: m.user.avatar,
                      role: m.role,
                  }))
            : [];

        const projectsOverview = projects.slice(0, 4).map((project) => ({
            _id: project._id,
            name: project.name,
            description: project.description,
            progress: project.progress,
            status: project.status,
            tasks: project.tasks,
            members: project.members,
            dueDate: project.dueDate,
            teamMembers: workspaceMembers.slice(0, 4),
        }));

        let recentActivity;
        if (activityDocs.length > 0) {
            recentActivity = activityDocs.map((item) => ({
                id: item._id,
                type:
                    item.entityType === "task" && item.action === "completed"
                        ? "task_done"
                        : item.entityType,
                text: item.message,
                actor: item.user?.name || "You",
                timestamp: item.createdAt,
            }));
        } else {
            const recentProjects = projects.slice(0, 3).map((project) => ({
                id: `project-${project._id}`,
                type: "project",
                text: `Project "${project.name}" (${project.status})`,
                actor: "Workspace",
                timestamp: project.updatedAt || project.createdAt,
            }));

            const recentTaskEvents = [...tasks]
                .sort(
                    (a, b) =>
                        new Date(b.updatedAt || b.createdAt) -
                        new Date(a.updatedAt || a.createdAt)
                )
                .slice(0, 4)
                .map((task) => ({
                    id: `task-${task._id}`,
                    type: task.status === "Done" ? "task_done" : "task",
                    text:
                        task.status === "Done"
                            ? `Completed "${task.title}"`
                            : `Task "${task.title}" (${task.status})`,
                    actor: task.assignee?.name || "Workspace",
                    timestamp: task.updatedAt || task.createdAt,
                }));

            recentActivity = [...recentTaskEvents, ...recentProjects]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 6);
        }

        const teamOverview = activeWorkspace
            ? {
                  workspaceId: activeWorkspace._id,
                  workspaceName: activeWorkspace.name,
                  members: workspaceMembers,
              }
            : null;

        // Productivity overview metrics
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

        const taskStatusDistribution = {
            Todo: tasks.filter((t) => t.status === "Todo").length,
            "In Progress": tasks.filter((t) => t.status === "In Progress")
                .length,
            Review: tasks.filter((t) => t.status === "Review").length,
            Done: completedTasks.length,
        };

        const overallProjectProgress =
            projects.length === 0
                ? 0
                : Math.round(
                      projects.reduce((acc, p) => acc + (p.progress || 0), 0) /
                          projects.length
                  );

        const completionRate =
            tasks.length === 0
                ? 0
                : Math.round((completedTasks.length / tasks.length) * 100);

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    activeProjects,
                    totalProjects: projects.length,
                    completedProjects,
                    tasksDue: pendingTasks.length,
                    highPriorityPending,
                    completedTasks: completedTasks.length,
                    totalTasks: tasks.length,
                    upcomingDeadlines: upcomingDeadlinesList.length,
                    overdueTasks: overdueTasksList.length,
                },
                todayTasks,
                upcomingDeadlines,
                projectsOverview,
                recentActivity,
                teamOverview,
                productivity: {
                    weeklyVelocity: days,
                    taskStatusDistribution,
                    overallProjectProgress,
                    completionRate,
                },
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
