import mongoose from "mongoose";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import { httpError } from "./httpError.js";

export const sameId = (a, b) => String(a?._id ?? a ?? "").toLowerCase() === String(b?._id ?? b ?? "").toLowerCase();

export function workspaceRole(workspace, userId) {
    if (sameId(workspace.owner, userId)) return "Owner";
    if (workspace.kind === "personal") return null;
    const member = workspace.members.find((entry) => entry.user && sameId(entry.user, userId));
    if (member?.role === "Admin") return "Admin";
    return member ? "Member" : null;
}

export const canManage = (role) => role === "Owner" || role === "Admin";

export function requireManager(role) {
    if (!canManage(role)) throw httpError(403, "Only owners and admins can perform this action.");
}

export function projectRole(project, workspace, userId) {
    if (!project.workspace) return sameId(project.owner, userId) ? "Owner" : null;
    if (!workspace) return null;
    const role = workspaceRole(workspace, userId);
    if (!role || canManage(role) || project.visibility !== "restricted") return role;
    return project.projectMembers?.some((member) => sameId(member, userId)) ? role : null;
}

export function getAccessibleWorkspaces(userId) {
    return Workspace.find({ $or: [{ owner: userId }, { kind: { $ne: "personal" }, "members.user": userId }] }).sort({ createdAt: 1 });
}

export async function verifyWorkspaceAccess(workspaceId, userId) {
    if (!mongoose.isObjectIdOrHexString(workspaceId)) throw httpError(400, "Invalid workspace ID.");
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw httpError(404, "Workspace not found.");
    if (!workspaceRole(workspace, userId)) throw httpError(403, "You do not have access to this workspace.");
    return workspace;
}

async function workspaceScopes(userId, workspaceId) {
    const all = await getAccessibleWorkspaces(userId);
    if (workspaceId == null || workspaceId === "all") return { workspaces: all.filter((workspace) => !workspace.archivedAt), includePrivate: true };
    const workspace = await verifyWorkspaceAccess(workspaceId, userId);
    const firstOwned = all.find((entry) => entry.kind === undefined && sameId(entry.owner, userId));
    const includePrivate = workspace.kind === "personal" ? sameId(workspace.owner, userId) : sameId(firstOwned?._id, workspace._id);
    return { workspaces: [workspace], includePrivate };
}

function visibleProjects(userId, workspaces, includePrivate) {
    const managed = workspaces.filter((workspace) => canManage(workspaceRole(workspace, userId))).map((workspace) => workspace._id);
    const joined = workspaces.map((workspace) => workspace._id);
    return { $or: [
        ...(includePrivate ? [{ workspace: null, owner: userId }] : []),
        { workspace: { $in: managed } },
        { workspace: { $in: joined }, visibility: { $ne: "restricted" } },
        { workspace: { $in: joined }, projectMembers: userId },
    ] };
}

export async function buildProjectScopeFilter(userId, workspaceId, archive = "active") {
    const { workspaces, includePrivate } = await workspaceScopes(userId, workspaceId);
    const archiveFilter = archive === "all" ? {} : { archivedAt: archive === "archived" ? { $ne: null } : null };
    return { ...visibleProjects(userId, workspaces, includePrivate), ...archiveFilter };
}

export async function buildActivityScopeFilter(userId, workspaceId) {
    const { workspaces, includePrivate } = await workspaceScopes(userId, workspaceId);
    const projects = await Project.find(visibleProjects(userId, workspaces, includePrivate)).select("_id");
    const projectIds = projects.map((project) => project._id);
    const tasks = await Task.find({ project: { $in: projectIds } }).select("_id");
    return { $and: [
        { $or: [
            ...(includePrivate ? [{ workspace: null, user: userId }] : []),
            { workspace: { $in: workspaces.map((entry) => entry._id) } },
        ] },
        { $or: [
            { entityType: { $in: ["workspace", "member", "auth"] } },
            { projectRef: { $in: projectIds } },
            { projectRef: null, entityType: "project", entityId: { $in: projectIds } },
            { projectRef: null, entityType: "task", entityId: { $in: tasks.map((task) => task._id) } },
            { entityType: "project", publicDeletion: true },
        ] },
    ] };
}

export async function getProjectAccess(projectId, userId) {
    if (!mongoose.isObjectIdOrHexString(projectId)) throw httpError(400, "Invalid project ID.");
    const project = await Project.findById(projectId);
    if (!project) return null;
    const workspace = project.workspace ? await Workspace.findById(project.workspace) : null;
    const role = projectRole(project, workspace, userId);
    return role ? { project, workspace, role } : null;
}

export async function findAccessibleProject(projectId, userId) {
    return (await getProjectAccess(projectId, userId))?.project ?? null;
}

export function requireActiveProject(project) {
    if (project.archivedAt) throw httpError(409, "Restore this project before changing its tasks.");
}
