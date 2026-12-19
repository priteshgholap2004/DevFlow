import Task from "../models/Task.js";
import { httpError } from "./httpError.js";
import { sameId } from "./workspaceAccess.js";

export const taskRank = (task) => task.position ?? new Date(task.createdAt ?? 0).getTime();

export function compareTaskOrder(a, b) {
    return taskRank(a) - taskRank(b) || String(a._id).localeCompare(String(b._id));
}

export async function validateTaskStructure(project, taskId, { parent, dependencies }) {
    const links = [...(parent ? [parent] : []), ...(dependencies ?? [])];
    if (!links.length) return;
    const tasks = await Task.find({ project }).select("parent dependencies");
    const graph = new Map(tasks.map((item) => [String(item._id), item]));
    if (links.some((id) => !graph.has(String(id)))) {
        throw httpError(400, "Subtasks and dependencies must belong to this project.");
    }

    const visited = new Set();
    while (links.length) {
        const id = String(links.pop());
        if (sameId(id, taskId)) throw httpError(409, "Task relationships cannot form a cycle.");
        if (visited.has(id)) continue;
        visited.add(id);
        const task = graph.get(id);
        if (task) links.push(...(task.parent ? [task.parent] : []), ...(task.dependencies ?? []));
    }
}

export function historyWith(task, actor, action, detail) {
    return [...(task.history ?? []), { actor: String(actor), action, detail, createdAt: new Date() }].slice(-100);
}
