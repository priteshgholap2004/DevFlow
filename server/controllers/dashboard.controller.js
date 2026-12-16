import Activity from "../models/Activity.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import { buildProjectScopeFilter } from "../utils/workspaceAccess.js";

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
                .sort({ createdAt: -1 })
                .limit(5),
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

        const todayTasks = pendingTasks.slice(0, 5).map((task) => ({
            _id: task._id,
            title: task.title,
            dueDate: task.dueDate,
            priority: task.priority,
            status: task.status,
            projectName: task.project?.name || "Project",
            projectId: task.project?._id || null,
            assignee: task.assignee || null,
        }));

        const projectsOverview = projects.slice(0, 4).map((project) => ({
            _id: project._id,
            name: project.name,
            description: project.description,
            progress: project.progress,
            status: project.status,
            tasks: project.tasks,
            dueDate: project.dueDate,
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
                timestamp: item.createdAt,
            }));
        } else {
            const recentProjects = projects.slice(0, 3).map((project) => ({
                id: `project-${project._id}`,
                type: "project",
                text: `Project "${project.name}" (${project.status})`,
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
                    timestamp: task.updatedAt || task.createdAt,
                }));

            recentActivity = [...recentTaskEvents, ...recentProjects]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 5);
        }

        const activeWorkspace =
            workspaces.find(
                (w) =>
                    requestedWorkspaceId &&
                    w._id.toString() === requestedWorkspaceId
            ) ||
            workspaces[0] ||
            null;

        const teamOverview = activeWorkspace
            ? {
                  workspaceId: activeWorkspace._id,
                  workspaceName: activeWorkspace.name,
                  members: activeWorkspace.members
                      .filter((m) => m.user)
                      .map((m) => ({
                          _id: m.user._id,
                          name: m.user.name,
                          email: m.user.email,
                          avatar: m.user.avatar,
                          role: m.role,
                      })),
              }
            : null;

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
                },
                todayTasks,
                projectsOverview,
                recentActivity,
                teamOverview,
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
