import { randomUUID } from "node:crypto";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { canEditTask, requireTask, requireTaskEdit, taskEvent } from "./task.controller.js";
import { cleanText, objectIds } from "../utils/advancedFields.js";
import { httpError } from "../utils/httpError.js";
import { canManage, projectRole, requireActiveProject, sameId } from "../utils/workspaceAccess.js";
import { historyWith } from "../utils/taskStructure.js";
import { consistentWrite, lockScope } from "../utils/writeConsistency.js";
import { recordNotification } from "../utils/notifications.js";

export const getTaskDetail = async (req, res) => {
    const { task, access } = await requireTask(req.params.id, req.user._id, true);
    const siblings = await Task.find({ project: access.project._id }).select("title parent status");
    const actorIds = [...new Set([
        ...(task.comments ?? []).flatMap(({ author, mentions }) => [author, ...(mentions ?? [])]),
        ...(task.history ?? []).map(({ actor }) => actor),
    ])].filter(Boolean);
    const people = await User.find({ _id: { $in: actorIds } }).select("name");
    const names = Object.fromEntries(people.map(({ _id, name }) => [String(_id), name]));
    const serialized = task.toObject ? task.toObject() : task;
    const { attachments, ...fields } = serialized;
    res.json({ success: true, data: {
        ...fields, attachments: (attachments ?? []).map(({ id, name, size, createdAt }) => ({ id, name, size, createdAt })),
        names, projectName: access.project.name, archived: Boolean(access.project.archivedAt || access.workspace?.archivedAt),
        canEdit: !access.project.archivedAt && !access.workspace?.archivedAt && canEditTask(task, access, req.user._id),
        canManage: canManage(access.role),
        siblings: siblings.filter(({ _id }) => !sameId(_id, task._id)).map(({ _id, title, parent, status }) => ({ _id, title, parent, status })),
    } });
};

async function change(req, action, apply, { edit = true, attachments = false, afterChange } = {}) {
    return consistentWrite(async () => {
        const { task, access } = await requireTask(req.params.id, req.user._id, attachments);
        requireActiveProject(access.project);
        if (edit) requireTaskEdit(task, access, req.user._id);
        await lockScope(access);
        const fields = await apply(task, access);
        await Task.findOneAndUpdate({ _id: task._id }, {
            ...fields, history: historyWith(task, req.user._id, action),
        }, { runValidators: true });
        await taskEvent(req.user._id, access, task, action);
        if (afterChange) await afterChange(task, access);
    });
}

export const saveChecklist = async (req, res) => {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length > 40) throw httpError(400, "Use up to 40 checklist items.");
    const checklist = items.map((item) => {
        if (typeof item?.done !== "boolean") throw httpError(400, "Invalid checklist item.");
        return { title: cleanText(item.title, 160, "checklist title"), done: item.done };
    });
    await change(req, "updated checklist on", () => ({ checklist }));
    res.json({ success: true });
};

export const addComment = async (req, res) => {
    const body = cleanText(req.body?.body, 2000, "comment");
    const mentions = objectIds(req.body?.mentions ?? [], 10, "mentions");
    await change(req, "commented on", async (task, access) => {
        const comments = task.comments ?? [];
        if (comments.length >= 100) throw httpError(409, "This task has reached its comment limit.");
        if (mentions.some((id) => !projectRole(access.project, access.workspace, id))) {
            throw httpError(400, "Mention people who have access to this project.");
        }
        const comment = { id: randomUUID(), author: String(req.user._id), body, mentions, createdAt: new Date() };
        return { comments: [...comments, comment] };
    }, { edit: false, afterChange: async (task, access) => {
        for (const recipient of mentions) {
            if (sameId(recipient, req.user._id)) continue;
            await recordNotification({
                recipient, workspace: access.project.workspace, project: access.project._id, task: task._id,
                kind: "mention", message: `You were mentioned in "${task.title}".`,
            });
        }
    } });
    res.status(201).json({ success: true });
};

export const deleteComment = async (req, res) => {
    await change(req, "removed comment from", (task, access) => {
        const comment = task.comments?.find((entry) => entry.id === req.params.commentId);
        if (!comment) throw httpError(404, "Comment not found.");
        if (!sameId(comment.author, req.user._id) && !canManage(access.role)) throw httpError(403, "Only the author or a manager can remove this comment.");
        return { comments: task.comments.filter((entry) => entry.id !== comment.id) };
    }, { edit: false });
    res.json({ success: true });
};

const maxAttachment = 256 * 1024;
const signatures = {
    png: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    jpg: Buffer.from([255, 216, 255]),
    pdf: Buffer.from("%PDF-"),
};

function validateAttachment(input) {
    const name = cleanText(input?.name, 120, "attachment name");
    if (!/^[\p{L}\p{N}_.() -]+\.(?:pdf|png|jpe?g|txt)$/iu.test(name) || name.startsWith(".")) {
        throw httpError(400, "Use a PDF, PNG, JPEG, or text file with a valid file name.");
    }
    const encoded = input?.data;
    if (typeof encoded !== "string" || encoded.length > Math.ceil(maxAttachment / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
        throw httpError(400, "Select a file up to 256 KiB.");
    }
    const bytes = Buffer.from(encoded, "base64");
    if (!bytes.length || bytes.length > maxAttachment || bytes.toString("base64") !== encoded) throw httpError(400, "Invalid attachment data.");
    const ext = name.split(".").at(-1).toLowerCase();
    if (ext === "txt") {
        try {
            if (new TextDecoder("utf-8", { fatal: true }).decode(bytes).includes("\0")) throw new Error();
        } catch {
            throw httpError(400, "Upload UTF-8 text.");
        }
    } else {
        const signature = signatures[ext === "jpeg" ? "jpg" : ext];
        if (bytes.length <= signature.length || !bytes.subarray(0, signature.length).equals(signature)) {
            throw httpError(400, "The file contents do not match its extension.");
        }
    }
    return { id: randomUUID(), name, size: bytes.length, data: encoded, createdAt: new Date() };
}

export const uploadAttachment = async (req, res) => {
    const entry = validateAttachment(req.body);
    await change(req, "added attachment to", (task) => {
        const attachments = task.attachments ?? [];
        if (attachments.length >= 8) throw httpError(409, "Use up to eight attachments per task.");
        return { attachments: [...attachments, entry] };
    }, { attachments: true });
    res.status(201).json({ success: true });
};

export const downloadAttachment = async (req, res) => {
    const { task } = await requireTask(req.params.id, req.user._id, true);
    const file = task.attachments?.find(({ id }) => id === req.params.attachmentId);
    if (!file) throw httpError(404, "Attachment not found.");
    res.attachment(file.name).set("Content-Type", "application/octet-stream").set("Cache-Control", "private, no-store");
    res.send(Buffer.from(file.data, "base64"));
};

export const deleteAttachment = async (req, res) => {
    await change(req, "removed attachment from", (task) => {
        const attachments = task.attachments ?? [];
        const next = attachments.filter(({ id }) => id !== req.params.attachmentId);
        if (next.length === attachments.length) throw httpError(404, "Attachment not found.");
        return { attachments: next };
    }, { attachments: true });
    res.json({ success: true });
};
