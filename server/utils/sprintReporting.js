import Sprint from "../models/Sprint.js";
import { sameId } from "./workspaceAccess.js";

export const remainingPoints = (task) => task && task.status !== "Done" ? task.storyPoints ?? 0 : 0;

export async function sprintDelta(project, previous, next) {
    const ids = [...new Set([previous?.sprint, next?.sprint].filter(Boolean).map(String))];
    if (!ids.length) return;
    const sprint = await Sprint.findOne({ _id: { $in: ids }, project, state: "active", reportingStartedAt: { $ne: null } })
        .select("_id reportingStartedAt");
    if (!sprint?.reportingStartedAt) return;
    const before = sameId(previous?.sprint, sprint._id) ? remainingPoints(previous) : 0;
    const after = sameId(next?.sprint, sprint._id) ? remainingPoints(next) : 0;
    const delta = after - before;
    if (delta) return { sprint: sprint._id, delta };
}
