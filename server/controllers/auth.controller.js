import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import validator from "validator";
import User from "../models/User.js";
import GitHubConnection from "../models/GitHubConnection.js";
import AuthChallenge from "../models/AuthChallenge.js";
import Invitation from "../models/Invitation.js";
import Notification from "../models/Notification.js";
import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import Project from "../models/Project.js";
import { createDefaultWorkspace } from "./workspace.controller.js";
import { httpError, validateFields } from "../utils/httpError.js";
import { canCascade, consistentWrite, lockActiveAccount, lockScope } from "../utils/writeConsistency.js";
import { sameId } from "../utils/workspaceAccess.js";
import { issueChallenge, useChallenge } from "../utils/authChallenges.js";
import { sendCode } from "../utils/mailRelay.js";
import generateToken from "../utils/generateToken.js";

const recoveryMessage = "If the account can receive a reset code, check your email.";
const invalidCode = () => httpError(400, "Invalid, expired, or used code.");
const emailKey = (kind, email) => `${kind}:${email}`;
const versionOf = (user) => user.sessionVersion ?? 0;

function publicUser(user) {
    return { _id: user._id, name: user.name, email: user.email, avatar: user.avatar, emailVerified: Boolean(user.emailVerifiedAt) };
}

function sendSession(res, user, status = 200) {
    res.status(status).json({ success: true, token: generateToken(user), data: publicUser(user) });
}

function readEmail(value) {
    const email = typeof value === "string" && value.trim().toLowerCase();
    if (!email || email.length > 254 || !validator.isEmail(email) || email.endsWith(".invalid")) {
        throw httpError(400, "Enter a valid email address.");
    }
    return email;
}

function readCode(value) {
    if (typeof value !== "string" || !/^\d{8}$/.test(value)) throw invalidCode();
    return value;
}

function validatePassword(value) {
    if (typeof value !== "string" || value.length < 6 || bcrypt.truncates(value)) {
        throw httpError(400, "Password must be at least 6 characters and at most 72 UTF-8 bytes.");
    }
    return value;
}

function requireMailer(req) {
    if (!req.app.locals.sendMail) throw httpError(503, "Email delivery is temporarily unavailable.");
    return req.app.locals.sendMail;
}

async function newCode(sendMail, key, email, payload, action) {
    const issued = await issueChallenge(key, payload);
    if (!issued) throw httpError(429, "A code was sent recently. Wait before requesting another.");
    await sendCode(sendMail, email, issued.code, action);
}

async function activeSession(req) {
    const user = await User.findById(req.user._id);
    if (!user || user.deletedAt || versionOf(user) !== versionOf(req.user)) {
        throw httpError(401, "Sign in again to continue.");
    }
    return user;
}

async function checkCurrentPassword(user, password) {
    if (!password || !await bcrypt.compare(password, user.password)) {
        throw httpError(400, "Current password is incorrect.");
    }
}

export const registerUser = async (req, res) => {
    validateFields(req.body, { name: 160, email: 254, password: 72 });
    const name = req.body.name?.trim();
    if (!name) throw httpError(400, "Name is required.");
    const email = readEmail(req.body.email);
    const password = validatePassword(req.body.password);
    if (await User.findOne({ email })) throw httpError(400, "Email already registered.");
    const sendMail = requireMailer(req);
    const passwordHash = await bcrypt.hash(password, 10);
    await newCode(sendMail, emailKey("register", email), email, { name, passwordHash }, "Verify your email");
    res.status(202).json({ success: true, message: "Check your email for a verification code." });
};

export const resendRegistration = async (req, res) => {
    const email = readEmail(req.body?.email);
    const sendMail = requireMailer(req);
    const key = emailKey("register", email);
    const pending = await AuthChallenge.findOne({ key });
    if (!pending?.payload?.passwordHash || pending.consumedAt) {
        throw httpError(400, "Start registration to receive a verification code.");
    }
    const { name, passwordHash } = pending.payload;
    await newCode(sendMail, key, email, { name, passwordHash }, "Verify your email");
    res.status(202).json({ success: true, message: "Check your email for a new code." });
};

export const verifyRegistration = async (req, res) => {
    const email = readEmail(req.body?.email);
    const code = readCode(req.body?.code);
    const user = await useChallenge(emailKey("register", email), code, async ({ name, passwordHash }) => {
        if (await User.findOne({ email })) throw httpError(409, "Email already registered.");
        const created = await User.create({ name, email, password: passwordHash, emailVerifiedAt: new Date() });
        await createDefaultWorkspace(created._id);
        return created;
    });
    if (!user) throw invalidCode();
    sendSession(res, user, 201);
};

export const loginUser = async (req, res) => {
    validateFields(req.body, { email: 254, password: 1000 });
    const { email, password } = req.body;
    if (!email?.trim() || !password) throw httpError(400, "Email and password are required.");
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || user.deletedAt || !await bcrypt.compare(password, user.password)) {
        throw httpError(400, "Invalid credentials.");
    }
    sendSession(res, user);
};

export const requestPasswordReset = (req, res) => {
    const email = readEmail(req.body?.email);
    const sendMail = requireMailer(req);
    res.status(202).json({ success: true, message: recoveryMessage });
    // Keep transport latency and per-account throttling out of the public response.
    void (async () => {
        const user = await User.findOne({ email });
        if (!user || user.deletedAt || !user.emailVerifiedAt) return;
        const issued = await issueChallenge(emailKey("reset", email), {
            id: String(user._id), version: versionOf(user),
        });
        if (issued) await sendCode(sendMail, email, issued.code, "Reset your password");
    })().catch(() => console.error("Password reset email could not be processed."));
};

export const resetPassword = async (req, res) => {
    const email = readEmail(req.body?.email);
    const code = readCode(req.body?.code);
    const newPassword = validatePassword(req.body?.newPassword);
    const changed = await useChallenge(emailKey("reset", email), code, async ({ id, version }) => {
        const user = await User.findById(id);
        if (!user || user.deletedAt || !user.emailVerifiedAt || user.email !== email || versionOf(user) !== version) return null;
        const password = await bcrypt.hash(newPassword, 10);
        return User.findOneAndUpdate({ _id: id, password: user.password }, { password, sessionVersion: version + 1 });
    });
    if (!changed) throw invalidCode();
    res.json({ success: true, message: "Password updated. Sign in with your new password." });
};

export const getCurrentUser = (req, res) => res.json({ success: true, data: publicUser(req.user) });

export const updateProfile = async (req, res) => {
    validateFields(req.body, { name: 160, email: 254, avatar: 2048 });
    const user = await activeSession(req);
    const updates = {};
    if (req.body.email !== undefined && readEmail(req.body.email) !== user.email) {
        throw httpError(409, "Use email verification to change your address.");
    }
    if (req.body.name !== undefined) {
        updates.name = req.body.name.trim();
        if (!updates.name) throw httpError(400, "Name cannot be empty.");
    }
    if (req.body.avatar !== undefined) {
        const avatar = req.body.avatar.trim();
        if (avatar && !validator.isURL(avatar, { protocols: ["https", "http"], require_protocol: true })) {
            throw httpError(400, "Enter a valid avatar URL or upload an image.");
        }
        updates.avatar = avatar;
    }
    const updated = Object.keys(updates).length
        ? await User.findOneAndUpdate({ _id: user._id, deletedAt: null }, updates, { returnDocument: "after" })
        : user;
    if (!updated) throw httpError(401, "Sign in again to continue.");
    res.json({ success: true, message: "Profile updated successfully.", data: publicUser(updated) });
};

export const updatePassword = async (req, res) => {
    validateFields(req.body, { currentPassword: 1000, newPassword: 72 });
    const newPassword = validatePassword(req.body.newPassword);
    const updated = await consistentWrite(async () => {
        const user = await activeSession(req);
        await checkCurrentPassword(user, req.body.currentPassword);
        const password = await bcrypt.hash(newPassword, 10);
        return User.findOneAndUpdate({ _id: user._id, password: user.password }, {
            password, sessionVersion: versionOf(user) + 1,
        }, { returnDocument: "after" });
    });
    if (!updated) throw httpError(409, "Password changed during this request. Try again.");
    sendSession(res, updated);
};

export const requestEmailChange = async (req, res) => {
    validateFields(req.body, { email: 254, currentPassword: 1000 });
    const email = readEmail(req.body.email);
    const user = await activeSession(req);
    await checkCurrentPassword(user, req.body.currentPassword);
    const existing = await User.findOne({ email });
    if (existing && (!sameId(existing._id, user._id) || user.emailVerifiedAt)) {
        throw httpError(409, "Choose a different email address.");
    }
    const sendMail = requireMailer(req);
    await newCode(sendMail, emailKey("email", user._id), email, {
        email, oldEmail: user.email, version: versionOf(user),
    }, "Confirm your new email");
    if (user.email !== email) {
        void sendMail({
            to: user.email,
            subject: "DevFlow email change requested",
            text: "An email address change was requested on your DevFlow account. If this was not you, change your password and review your account.",
        }).catch(() => console.error("Email change notification could not be delivered."));
    }
    res.status(202).json({ success: true, message: "Check your email for the verification code." });
};

export const verifyEmailChange = async (req, res) => {
    const code = readCode(req.body?.code);
    const updated = await useChallenge(emailKey("email", req.user._id), code, async ({ email, oldEmail, version }) => {
        const user = await activeSession(req);
        if (versionOf(user) !== version || user.email !== oldEmail) return null;
        const existing = await User.findOne({ email });
        if (existing && !sameId(existing._id, user._id)) throw httpError(409, "Choose a different email address.");
        return User.findOneAndUpdate({ _id: user._id }, {
            email, emailVerifiedAt: new Date(), sessionVersion: version + 1,
        }, { returnDocument: "after", runValidators: true });
    });
    if (!updated) throw invalidCode();
    sendSession(res, updated);
};

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export const uploadAvatar = async (req, res) => {
    const { image } = req.body ?? {};
    const maxBytes = 192 * 1024;
    if (typeof image !== "string" || image.length > Math.ceil(maxBytes / 3) * 4 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) throw httpError(400, "Upload a PNG image up to 192 KiB.");
    const png = Buffer.from(image, "base64");
    if (png.length < 45 || png.length > maxBytes || !png.subarray(0, 8).equals(pngSignature) ||
        png.readUInt32BE(8) !== 13 || png.toString("ascii", 12, 16) !== "IHDR" ||
        [png.readUInt32BE(16), png.readUInt32BE(20)].some((length) => length < 1 || length > 192) ||
        png.toString("ascii", png.length - 8, png.length - 4) !== "IEND") {
        throw httpError(400, "Upload a PNG image up to 192 by 192 pixels.");
    }
    const user = await User.findOneAndUpdate({ _id: req.user._id, deletedAt: null }, {
        avatar: `data:image/png;base64,${png.toString("base64")}`,
    }, { returnDocument: "after" });
    if (!user) throw httpError(401, "Sign in again to continue.");
    res.json({ success: true, data: publicUser(user) });
};

export const deleteAccount = async (req, res) => {
    validateFields(req.body, { confirmation: 20, currentPassword: 1000 });
    if (req.body.confirmation !== "DELETE") throw httpError(400, "Type DELETE to confirm.");
    if (!canCascade()) throw httpError(409, "Account deletion requires a MongoDB replica set in persistent mode.");
    await consistentWrite(async () => {
        const user = await activeSession(req);
        await checkCurrentPassword(user, req.body.currentPassword);
        await lockActiveAccount(user._id);
        const owned = await Workspace.find({ owner: user._id });
        const ownedIds = owned.map((workspace) => workspace._id);
        if (owned.some((workspace) => workspace.members.some((member) => !sameId(member.user, user._id)))) {
            throw httpError(409, "Shared workspace ownership must be resolved before deleting this account.");
        }
        for (const workspace of owned) await lockScope({ workspace }, { allowArchived: true });
        const ownedProjects = await Project.countDocuments({
            $or: [{ owner: user._id, workspace: null }, { workspace: { $in: ownedIds } }],
        });
        if (ownedProjects) throw httpError(409, "Remove projects from your personal and owned workspaces before deleting this account.");

        const memberships = await Workspace.find({ "members.user": user._id });
        for (const workspace of memberships) {
            if (sameId(workspace.owner, user._id)) continue;
            await lockScope({ workspace }, { allowArchived: true });
            await Workspace.findOneAndUpdate({ _id: workspace._id }, {
                members: workspace.members.filter((member) => !sameId(member.user, user._id)),
            });
        }
        await Task.updateMany({ assignee: user._id }, { $set: { assignee: null } });
        await Project.updateMany({ projectMembers: user._id }, { $pull: { projectMembers: user._id } });
        await Workspace.deleteMany({ _id: { $in: ownedIds } });
        await Invitation.deleteMany({ email: user.email, state: "pending" });
        await Notification.deleteMany({ recipient: user._id });
        await GitHubConnection.deleteMany({ user: user._id });
        await AuthChallenge.deleteMany({ key: { $in: [emailKey("reset", user.email), emailKey("email", user._id)] } });
        await User.findOneAndUpdate({ _id: user._id }, {
            name: "Deleted account", email: `${user._id}@accounts.invalid`,
            password: `disabled-${randomUUID()}`, avatar: "", emailVerifiedAt: null,
            deletedAt: new Date(), sessionVersion: versionOf(user) + 1,
        });
    });
    res.json({ success: true, message: "Account deleted." });
};
