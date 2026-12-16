import mongoose from "mongoose";
import Project from "../models/Project.js";
import Workspace from "../models/Workspace.js";

export async function getAccessibleWorkspaces(userId) {
    return Workspace.find({
        $or: [{ owner: userId }, { "members.user": userId }],
    }).sort({ createdAt: 1 });
}

export async function verifyWorkspaceAccess(workspaceId, userId) {
    if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        const err = new Error("Invalid workspace ID");
        err.status = 400;
        throw err;
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
        const err = new Error("Workspace not found");
        err.status = 404;
        throw err;
    }

    const isOwner = workspace.owner.toString() === userId.toString();
    const isMember = workspace.members.some(
        (m) => (m.user._id || m.user).toString() === userId.toString()
    );

    if (!isOwner && !isMember) {
        const err = new Error("You do not have access to this workspace.");
        err.status = 403;
        throw err;
    }

    return workspace;
}

export async function buildProjectScopeFilter(userId, workspaceId) {
    const workspaces = await getAccessibleWorkspaces(userId);
    const accessibleIds = workspaces.map((w) => w._id);

    if (workspaceId && workspaceId !== "all") {
        await verifyWorkspaceAccess(workspaceId, userId);

        const isDefaultWorkspace =
            workspaces[0] &&
            workspaces[0]._id.toString() === workspaceId.toString();

        if (isDefaultWorkspace) {
            return {
                $or: [
                    { workspace: workspaceId },
                    { owner: userId, workspace: null },
                ],
            };
        }

        return { workspace: workspaceId };
    }

    if (accessibleIds.length === 0) {
        return { owner: userId };
    }

    return {
        $or: [{ owner: userId }, { workspace: { $in: accessibleIds } }],
    };
}

export async function findAccessibleProject(projectId, userId) {
    const project = await Project.findById(projectId);
    if (!project) {
        return null;
    }

    if (project.owner.toString() === userId.toString()) {
        return project;
    }

    if (project.workspace) {
        const workspace = await Workspace.findById(project.workspace);
        if (workspace) {
            const isMember =
                workspace.owner.toString() === userId.toString() ||
                workspace.members.some(
                    (m) => (m.user._id || m.user).toString() === userId.toString()
                );
            if (isMember) {
                return project;
            }
        }
    }

    return null;
}
