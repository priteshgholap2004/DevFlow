import Activity from "../models/Activity.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import { buildActivityScopeFilter, buildProjectScopeFilter, getAccessibleWorkspaces, sameId, workspaceRole } from "../utils/workspaceAccess.js";

import { withProjectStats } from "../utils/syncProjectStats.js";
import { sendError } from "../utils/httpError.js";
import { dayKey, offsetDay, weeklyVelocity } from "../utils/dates.js";

export const getDashboardSummary = async (req, res) => {
    try {
        const ownerId = req.user._id;
        const requestedWorkspaceId = req.query.workspaceId;

        const projectFilter = await buildProjectScopeFilter(
            ownerId,
            requestedWorkspaceId
        );
        const projectDocs = await Project.find(projectFilter).sort({
            createdAt: -1,
        });
        const projectIds = projectDocs.map((p) => p._id);
        const activityScope = await buildActivityScopeFilter(ownerId, requestedWorkspaceId);

        const [tasks, workspaces, activityDocs] = await Promise.all([
            Task.find({ project: { $in: projectIds } })
                .populate("project", "name")
                .populate("assignee", "name avatar")
                .sort({ dueDate: 1, createdAt: -1 }),
            getAccessibleWorkspaces(ownerId)
                .populate("owner", "name email avatar")
                .populate("members.user", "name email avatar"),
            Activity.find(activityScope)
                .populate("user", "name avatar")
                .sort({ createdAt: -1 })
                .limit(6),
        ]);

        const projects = await withProjectStats(projectDocs, tasks);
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

        const today = dayKey(new Date());
        const nextWeek = offsetDay(today, 7);

        const overdueTasksList = pendingTasks.filter(
            (task) => task.dueDate && dayKey(task.dueDate) < today
        );
        const upcomingDeadlinesList = pendingTasks.filter(
            (task) => task.dueDate && dayKey(task.dueDate) >= today && dayKey(task.dueDate) < nextWeek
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
                    dayKey(task.dueDate) < today
            ),
        });

        const todayTasks = pendingTasks.filter((task) => task.dueDate && dayKey(task.dueDate) === today)
            .slice(0, 5).map(formatTaskSummary);
        const upcomingDeadlines = upcomingDeadlinesList.slice(0, 6).map(formatTaskSummary);

        const activeWorkspace =
            workspaces.find(
                (w) =>
                    requestedWorkspaceId &&
                    w._id.toString() === requestedWorkspaceId
            ) ||
            workspaces[0] ||
            null;

        const memberProfile = (user, role) => ({
            _id: user._id, name: user.name, email: user.email, avatar: user.avatar, role,
        });
        const rosters = new Map(workspaces.map((workspace) => [
            String(workspace._id),
            [
                ...(workspace.owner ? [memberProfile(workspace.owner, "Owner")] : []),
                ...workspace.members.filter(({ user }) => user && !sameId(user, workspace.owner))
                    .map(({ user }) => memberProfile(user, workspaceRole(workspace, user))),
            ],
        ]));
        const workspaceMembers = rosters.get(String(activeWorkspace?._id)) ?? [];

        const projectsOverview = projects.slice(0, 4).map((project) => ({
            _id: project._id,
            name: project.name,
            description: project.description,
            progress: project.progress,
            status: project.status,
            tasks: project.tasks,
            members: project.members,
            dueDate: project.dueDate,
            teamMembers: project.workspace
                ? (rosters.get(String(project.workspace)) ?? []).filter((member) => project.visibility !== "restricted" ||
                    ["Owner", "Admin"].includes(member.role) || project.projectMembers?.some((id) => sameId(id, member._id))).slice(0, 4)
                : [memberProfile(req.user, "Owner")],
        }));

        const recentActivity = activityDocs.map((item) => ({
            id: item._id,
            type: item.entityType === "task" && item.action === "completed" ? "task_done" : item.entityType,
            text: item.message,
            actor: item.user?.name || "Unknown",
            timestamp: item.createdAt,
        }));

        const teamOverview = activeWorkspace
            ? {
                  workspaceId: activeWorkspace._id,
                  workspaceName: activeWorkspace.name,
                  members: workspaceMembers,
              }
            : null;

        const days = weeklyVelocity(tasks, today);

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
        sendError(res, error);
    }
};
