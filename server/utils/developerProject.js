import mongoose from "mongoose";
import { httpError } from "./httpError.js";
import { recordActivity } from "./recordActivity.js";
import { getProjectAccess } from "./workspaceAccess.js";
import { consistentWrite, lockScope } from "./writeConsistency.js";

export function developerId(value, label) {
    if (!mongoose.isObjectIdOrHexString(value)) throw httpError(400, `Invalid ${label} ID.`);
    return String(value).toLowerCase();
}

export function developerPage(value = "1") {
    if (typeof value !== "string" || !/^[1-9]\d{0,3}$/.test(value)) throw httpError(400, "Invalid page.");
    return Number(value);
}

export async function requireDeveloperProject(req) {
    const access = await getProjectAccess(req.params.id, req.user._id);
    if (!access) throw httpError(404, "Project not found.");
    return access;
}

export function writeDeveloperProject(req, operation) {
    return consistentWrite(async () => {
        const access = await requireDeveloperProject(req);
        if (access.project.archivedAt) throw httpError(409, "Restore this project before making changes.");
        await lockScope(access);
        return operation(access);
    });
}

export function developerEvent(user, project, entity, entityType, action) {
    return recordActivity({
        user, workspace: project.workspace, projectRef: project._id,
        action, entityType, entityId: entity._id, entityName: entity.name ?? entity.title,
        message: `${action[0].toUpperCase()}${action.slice(1)} ${entityType} "${entity.name ?? entity.title}" in ${project.name}`,
    });
}
