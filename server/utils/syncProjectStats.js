import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import { projectRole } from "./workspaceAccess.js";

export async function withProjectStats(projects, tasks) {
    if (!projects.length) return [];
    const [projectTasks, workspaces] = await Promise.all([
        tasks ?? Task.find({ project: { $in: projects.map((project) => project._id) } }).select("project status"),
        Workspace.find({ _id: { $in: projects.map((project) => project.workspace).filter(Boolean) } }).select("owner members"),
    ]);
    const totals = new Map();
    for (const task of projectTasks) {
        const key = String(task.project?._id ?? task.project);
        const counts = totals.get(key) ?? { total: 0, done: 0 };
        counts.total++;
        if (task.status === "Done") counts.done++;
        totals.set(key, counts);
    }

    const workspaceById = new Map(workspaces.map((workspace) => [String(workspace._id), workspace]));
    return projects.map((project) => {
        const { total = 0, done = 0 } = totals.get(String(project._id)) ?? {};
        const workspace = workspaceById.get(String(project.workspace));
        const members = workspace
            ? [...new Set([String(workspace.owner), ...workspace.members.map(({ user }) => String(user))])]
                .filter((person) => projectRole(project, workspace, person)).length
            : project.workspace ? 0 : 1;
        return {
            ...(project.toObject ? project.toObject() : project),
            tasks: total,
            progress: total ? Math.round(done * 100 / total) : 0,
            members,
        };
    });
}
