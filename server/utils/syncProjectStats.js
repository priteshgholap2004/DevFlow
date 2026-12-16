import Project from "../models/Project.js";
import Task from "../models/Task.js";

export async function syncProjectTaskStats(projectId) {
    const tasks = await Task.find({
        project: projectId,
    }).select("status");

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "Done").length;
    const progress =
        totalTasks === 0
            ? 0
            : Math.round((completedTasks / totalTasks) * 100);

    await Project.findOneAndUpdate(
        { _id: projectId },
        {
            tasks: totalTasks,
            progress,
        }
    );
}
