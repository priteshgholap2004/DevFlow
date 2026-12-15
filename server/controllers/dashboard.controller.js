import Project from "../models/Project.js";
import Task from "../models/Task.js";

export const getDashboardSummary = async (req, res) => {
    try {
        const ownerId = req.user._id;

        const [projects, tasks] = await Promise.all([
            Project.find({ owner: ownerId }).sort({ createdAt: -1 }),
            Task.find({ owner: ownerId })
                .populate("project", "name")
                .sort({ dueDate: 1, createdAt: -1 }),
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

        const recentActivity = [...recentTaskEvents, ...recentProjects]
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 5);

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
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
