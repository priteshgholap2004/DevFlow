import mongoose from "mongoose";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import { recordActivity } from "../utils/recordActivity.js";

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getPopulatedWorkspace(workspaceId) {
    return Workspace.findById(workspaceId)
        .populate("owner", "name email avatar")
        .populate("members.user", "name email avatar");
}

function getMemberRole(workspace, userId) {
    const member = workspace.members.find(
        (m) => (m.user._id || m.user).toString() === userId.toString()
    );
    return member?.role || null;
}

export const getWorkspaces = async (req, res) => {
    try {
        let workspaces = await Workspace.find({
            $or: [{ owner: req.user._id }, { "members.user": req.user._id }],
        })
            .populate("owner", "name email avatar")
            .populate("members.user", "name email avatar")
            .sort({ createdAt: 1 });

        if (workspaces.length === 0) {
            const created = await Workspace.create({
                name: "Team Workspace",
                description: "Default workspace for your projects and tasks.",
                owner: req.user._id,
                members: [{ user: req.user._id, role: "Owner" }],
            });
            const populated = await getPopulatedWorkspace(created._id);
            workspaces = [populated];
        }

        res.status(200).json({
            success: true,
            count: workspaces.length,
            data: workspaces,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const createWorkspace = async (req, res) => {
    try {
        const name = req.body.name?.trim();
        const description = req.body.description?.trim() || "";

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Workspace name is required.",
            });
        }

        const workspace = await Workspace.create({
            name,
            description,
            owner: req.user._id,
            members: [{ user: req.user._id, role: "Owner" }],
        });

        await recordActivity({
            user: req.user._id,
            workspace: workspace._id,
            action: "created",
            entityType: "workspace",
            entityId: workspace._id,
            entityName: workspace.name,
            message: `Created workspace "${workspace.name}"`,
        });

        const populated = await getPopulatedWorkspace(workspace._id);

        res.status(201).json({
            success: true,
            message: "Workspace created successfully",
            data: populated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateWorkspace = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace ID",
            });
        }

        const workspace = await Workspace.findById(id);
        if (!workspace) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found",
            });
        }

        const role = getMemberRole(workspace, req.user._id);
        if (role !== "Owner" && role !== "Admin") {
            return res.status(403).json({
                success: false,
                message: "Only workspace owners or admins can update settings.",
            });
        }

        if (req.body.name !== undefined) {
            const trimmed = req.body.name.trim();
            if (!trimmed) {
                return res.status(400).json({
                    success: false,
                    message: "Workspace name cannot be empty.",
                });
            }
            workspace.name = trimmed;
        }
        if (req.body.description !== undefined) {
            workspace.description = req.body.description.trim();
        }

        await workspace.save();
        const populated = await getPopulatedWorkspace(workspace._id);

        res.status(200).json({
            success: true,
            message: "Workspace updated successfully",
            data: populated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const inviteMember = async (req, res) => {
    try {
        const { id } = req.params;
        const email = req.body.email?.trim().toLowerCase();
        const requestedRole = req.body.role === "Admin" ? "Admin" : "Member";

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace ID",
            });
        }

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Member email is required.",
            });
        }

        const workspace = await Workspace.findById(id);
        if (!workspace) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found",
            });
        }

        const actorRole = getMemberRole(workspace, req.user._id);
        if (actorRole !== "Owner" && actorRole !== "Admin") {
            return res.status(403).json({
                success: false,
                message: "Only workspace owners or admins can invite members.",
            });
        }

        const targetUser = await User.findOne({
            email: new RegExp(`^${escapeRegex(email)}$`, "i"),
        });

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: "No DevFlow user found with that email address.",
            });
        }

        const alreadyMember = workspace.members.some(
            (m) => m.user.toString() === targetUser._id.toString()
        );

        if (alreadyMember) {
            return res.status(400).json({
                success: false,
                message: "User is already a member of this workspace.",
            });
        }

        workspace.members.push({
            user: targetUser._id,
            role: requestedRole,
        });
        await workspace.save();

        await recordActivity({
            user: req.user._id,
            workspace: workspace._id,
            action: "invited",
            entityType: "member",
            entityId: targetUser._id,
            entityName: targetUser.name,
            message: `Added ${targetUser.name} (${requestedRole}) to "${workspace.name}"`,
        });

        const populated = await getPopulatedWorkspace(workspace._id);

        res.status(200).json({
            success: true,
            message: `${targetUser.name} added to workspace.`,
            data: populated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateMemberRole = async (req, res) => {
    try {
        const { id, userId } = req.params;
        const { role } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(id) ||
            !mongoose.Types.ObjectId.isValid(userId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace or user ID",
            });
        }

        if (!["Admin", "Member"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be Admin or Member.",
            });
        }

        const workspace = await Workspace.findById(id);
        if (!workspace) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found",
            });
        }

        if (workspace.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Only the workspace owner can change member roles.",
            });
        }

        if (workspace.owner.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: "Cannot change the role of the workspace owner.",
            });
        }

        const member = workspace.members.find(
            (m) => m.user.toString() === userId
        );
        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Member not found in this workspace.",
            });
        }

        member.role = role;
        await workspace.save();

        const populated = await getPopulatedWorkspace(workspace._id);

        res.status(200).json({
            success: true,
            message: "Member role updated.",
            data: populated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const removeMember = async (req, res) => {
    try {
        const { id, userId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(id) ||
            !mongoose.Types.ObjectId.isValid(userId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid workspace or user ID",
            });
        }

        const workspace = await Workspace.findById(id);
        if (!workspace) {
            return res.status(404).json({
                success: false,
                message: "Workspace not found",
            });
        }

        if (workspace.owner.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: "Cannot remove the workspace owner.",
            });
        }

        const actorRole = getMemberRole(workspace, req.user._id);
        const isSelf = req.user._id.toString() === userId;

        if (!isSelf && actorRole !== "Owner" && actorRole !== "Admin") {
            return res.status(403).json({
                success: false,
                message: "Only owners or admins can remove members.",
            });
        }

        const targetIndex = workspace.members.findIndex(
            (m) => m.user.toString() === userId
        );
        if (targetIndex === -1) {
            return res.status(404).json({
                success: false,
                message: "Member not found in this workspace.",
            });
        }

        workspace.members.splice(targetIndex, 1);
        await workspace.save();

        await recordActivity({
            user: req.user._id,
            workspace: workspace._id,
            action: "removed",
            entityType: "member",
            entityId: userId,
            message: `Removed a member from "${workspace.name}"`,
        });

        const populated = await getPopulatedWorkspace(workspace._id);

        res.status(200).json({
            success: true,
            message: "Member removed from workspace.",
            data: populated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
