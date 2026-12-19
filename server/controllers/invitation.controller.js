import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import validator from "validator";
import Invitation from "../models/Invitation.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import { httpError, validateFields } from "../utils/httpError.js";
import { requireManager, sameId, verifyWorkspaceAccess, workspaceRole } from "../utils/workspaceAccess.js";
import { canCascade, consistentWrite, lockActiveAccount, lockScope } from "../utils/writeConsistency.js";
import { recordActivity } from "../utils/recordActivity.js";
import { recordNotification } from "../utils/notifications.js";

const day = 24 * 60 * 60_000;
const tokenHash = (token) => createHash("sha256").update(token).digest("hex");
const inviteMissing = () => httpError(404, "Invitation not found or no longer available.");

function effectiveState(invite, now = new Date()) {
    return invite.state === "pending" && new Date(invite.expiresAt) <= now ? "expired" : invite.state;
}

function formatInvitation(invite, workspaceName) {
    return {
        _id: invite._id, workspace: invite.workspace, workspaceName,
        email: invite.email, role: invite.role, state: effectiveState(invite), expiresAt: invite.expiresAt,
    };
}

export const createInvitation = async (req, res) => {
    validateFields(req.body, { email: 254, role: 10 });
    const email = req.body.email?.trim().toLowerCase();
    const role = req.body.role ?? "Member";
    if (!email || !validator.isEmail(email)) throw httpError(400, "Enter a valid teammate email address.");
    if (!["Admin", "Member"].includes(role)) throw httpError(400, "Choose Admin or Member.");
    const token = randomBytes(32).toString("base64url");
    const { invite, workspace } = await consistentWrite(async () => {
        const current = await verifyWorkspaceAccess(req.params.id, req.user._id);
        requireManager(workspaceRole(current, req.user._id));
        if (current.kind === "personal") throw httpError(409, "Personal workspaces do not accept invitations.");
        await lockScope({ workspace: current });
        const recipient = await User.findOne({ email, deletedAt: null });
        if (recipient && workspaceRole(current, recipient._id)) throw httpError(409, "That person is already a member.");
        const existing = await Invitation.findOne({ workspace: current._id, email });
        if (existing && effectiveState(existing) === "pending") throw httpError(409, "There is already a pending invitation for this address.");
        const now = new Date();
        if (await Invitation.countDocuments({ workspace: current._id, state: "pending", expiresAt: { $gt: now } }) >= 50) {
            throw httpError(409, "Resolve pending invitations before sending more.");
        }
        const fields = {
            role, invitedBy: req.user._id, state: "pending", digest: tokenHash(token),
            expiresAt: new Date(now.getTime() + 7 * day), cleanupAt: new Date(now.getTime() + 30 * day),
        };
        const row = existing
            ? await Invitation.findOneAndUpdate({ _id: existing._id }, fields, { returnDocument: "after" })
            : await Invitation.create({ workspace: current._id, email, ...fields });
        await recordActivity({
            user: req.user._id, workspace: current._id, action: "invited", entityType: "workspace",
            entityId: current._id, message: `Sent a workspace invitation for "${current.name}".`,
        });
        if (existing) await Notification.deleteMany({ invitation: row._id });
        if (recipient?.emailVerifiedAt) {
            await recordNotification({
                recipient: recipient._id, workspace: current._id, invitation: row._id,
                kind: "invitation", message: `You were invited to "${current.name}".`,
            });
        }
        return { invite: row, workspace: current };
    });

    const { sendMail, invitationOrigin } = req.app.locals;
    let delivery = "in-app";
    if (sendMail && invitationOrigin) {
        try {
            await sendMail({
                to: email, subject: "DevFlow workspace invitation",
                text: `You were invited to "${workspace.name}" as ${role}. Sign in with this verified email to respond. This invitation expires in seven days.\n\n${invitationOrigin}/invitations#token=${token}`,
            });
            delivery = "email";
        } catch {
            delivery = "email-failed";
            console.error("Workspace invitation email could not be sent.");
        }
    }
    res.status(202).set("Cache-Control", "no-store").json({
        success: true, message: delivery === "email" ? "Invitation emailed." : "Invitation created in DevFlow.",
        data: { ...formatInvitation(invite, workspace.name), delivery },
    });
};

export const listWorkspaceInvitations = async (req, res) => {
    const workspace = await verifyWorkspaceAccess(req.params.id, req.user._id);
    requireManager(workspaceRole(workspace, req.user._id));
    const invites = await Invitation.find({ workspace: workspace._id }).sort({ updatedAt: -1 }).limit(100);
    res.set("Cache-Control", "no-store").json({ success: true, data: invites.map((invite) => formatInvitation(invite, workspace.name)) });
};

export const listIncomingInvitations = async (req, res) => {
    if (!req.user.emailVerifiedAt) return res.json({ success: true, data: [] });
    const invitations = await Invitation.find({
        email: req.user.email, state: "pending", expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 }).limit(50);
    const workspaces = await Workspace.find({
        _id: { $in: invitations.map((invite) => invite.workspace) }, archivedAt: null,
    }).select("name");
    const names = new Map(workspaces.map(({ _id, name }) => [String(_id), name]));
    const data = invitations.filter((row) => names.has(String(row.workspace)))
        .map((row) => formatInvitation(row, names.get(String(row.workspace))));
    res.set("Cache-Control", "no-store").json({ success: true, data });
};

export const revokeInvitation = async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.invitationId)) throw inviteMissing();
    await consistentWrite(async () => {
        const workspace = await verifyWorkspaceAccess(req.params.id, req.user._id);
        requireManager(workspaceRole(workspace, req.user._id));
        await lockScope({ workspace }, { allowArchived: true });
        const filter = { _id: req.params.invitationId, workspace: workspace._id, state: "pending" };
        const invite = await Invitation.findOne(filter);
        if (!invite || effectiveState(invite) !== "pending") throw inviteMissing();
        await Invitation.findOneAndUpdate(filter, { state: "revoked", digest: null });
    });
    res.json({ success: true });
};

async function respond(req, query) {
    const response = req.body?.response;
    if (!["accepted", "rejected"].includes(response)) throw httpError(400, "Choose accept or reject.");
    if (!req.user.emailVerifiedAt) throw httpError(403, "Verify your email before responding to an invitation.");
    return consistentWrite(async () => {
        const filter = { ...query, email: req.user.email, state: "pending" };
        const invite = await Invitation.findOne(filter);
        if (!invite || effectiveState(invite) !== "pending") throw inviteMissing();
        const workspace = await Workspace.findById(invite.workspace);
        if (!workspace || workspace.archivedAt || workspace.kind === "personal") throw inviteMissing();
        await lockScope({ workspace });
        await lockActiveAccount(req.user._id);
        const account = await User.findById(req.user._id);
        if (!account?.emailVerifiedAt || account.email !== invite.email || (account.sessionVersion ?? 0) !== (req.user.sessionVersion ?? 0)) {
            throw inviteMissing();
        }
        // Acceptance changes two documents. Refuse it if persistent storage cannot commit them together.
        if (response === "accepted" && !canCascade()) throw httpError(409, "Accepting invitations requires a MongoDB replica set.");
        if (response === "accepted" && !workspaceRole(workspace, account._id) && workspace.members.length >= 100) {
            throw httpError(409, "This workspace has reached its member limit.");
        }
        const claimed = await Invitation.findOneAndUpdate({
            ...filter, _id: invite._id, expiresAt: { $gt: new Date() },
        }, { state: response, digest: null });
        if (!claimed) throw inviteMissing();

        if (response === "accepted" && !workspaceRole(workspace, account._id)) {
            await Workspace.findOneAndUpdate({ _id: workspace._id }, {
                members: [...workspace.members, { user: account._id, role: invite.role, joinedAt: new Date() }],
            }, { runValidators: true });
            await recordActivity({
                user: account._id, workspace: workspace._id, action: "joined", entityType: "member",
                entityId: account._id, entityName: account.name, message: `${account.name} joined "${workspace.name}".`,
            });
        }
        return { workspace: workspace._id, state: response };
    });
}

export const respondToInvitation = async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.invitationId)) throw inviteMissing();
    const data = await respond(req, { _id: req.params.invitationId });
    res.json({ success: true, data });
};

export const respondToInvitationLink = async (req, res) => {
    if (typeof req.body?.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(req.body.token)) throw inviteMissing();
    const data = await respond(req, { digest: tokenHash(req.body.token) });
    res.json({ success: true, data });
};
