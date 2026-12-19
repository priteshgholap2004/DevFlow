import DeveloperResource from "../models/DeveloperResource.js";
import { cleanText } from "../utils/advancedFields.js";
import { validateDueDate } from "../utils/dates.js";
import { developerEvent, developerId, developerPage, requireDeveloperProject, writeDeveloperProject } from "../utils/developerProject.js";
import { httpError } from "../utils/httpError.js";
import { canManage, requireManager, sameId } from "../utils/workspaceAccess.js";

function resourceKind(req) {
    const { kind } = req.params;
    if (!["document", "snippet", "release"].includes(kind)) throw httpError(404, "Resource type not found.");
    return kind;
}

function resourceFields(kind, body) {
    const { title, body: text, language = "", version, releaseDate } = body ?? {};
    if (typeof text !== "string" || !text.trim() || text.length > 30_000) throw httpError(400, "Enter content up to 30,000 characters.");
    const fields = { title: cleanText(title, 160, "title"), body: text };
    if (kind === "snippet") fields.language = cleanText(language, 40, "language", { empty: true });
    if (kind === "release") {
        if (typeof version !== "string" || version.length > 40 || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
            throw httpError(400, "Enter a release version such as 1.2.3.");
        }
        if (typeof releaseDate !== "string" || releaseDate.length !== 10) throw httpError(400, "Choose a release date.");
        validateDueDate(releaseDate);
        Object.assign(fields, { version, releaseDate });
    }
    return fields;
}

async function requireResource(project, kind, id) {
    const resource = await DeveloperResource.findOne({ project, kind, _id: developerId(id, kind) });
    if (!resource) throw httpError(404, "Resource not found.");
    return resource;
}

function serialize(resource, access, user, content = false) {
    const { _id, kind, title, language, version, releaseDate, updatedAt, body, author } = resource;
    const active = !access.project.archivedAt && !access.workspace?.archivedAt;
    const canDelete = active && canManage(access.role);
    return { _id, kind, title, language, version, releaseDate, updatedAt, canDelete,
        canEdit: canDelete || (active && kind !== "release" && sameId(author, user)),
        ...(content ? { body } : {}),
    };
}

export const listResources = async (req, res) => {
    const kind = resourceKind(req);
    const access = await requireDeveloperProject(req);
    const page = developerPage(req.query.page);
    const order = kind === "release" ? { releaseDate: -1, _id: -1 } : { updatedAt: -1, _id: -1 };
    const items = await DeveloperResource.find({ project: access.project._id, kind }).select("-body")
        .sort(order).skip((page - 1) * 25).limit(26);
    res.json({ success: true, data: items.slice(0, 25).map((item) => serialize(item, access, req.user._id)), hasMore: items.length > 25 });
};

export const getResource = async (req, res) => {
    const kind = resourceKind(req);
    const access = await requireDeveloperProject(req);
    const item = await requireResource(access.project._id, kind, req.params.resourceId);
    res.json({ success: true, data: serialize(item, access, req.user._id, true) });
};

export const createResource = async (req, res) => {
    const kind = resourceKind(req);
    const fields = resourceFields(kind, req.body);
    const data = await writeDeveloperProject(req, async (access) => {
        if (kind === "release") requireManager(access.role);
        const project = access.project;
        if (kind === "release" && await DeveloperResource.findOne({ kind, project: project._id, version: fields.version })) {
            throw httpError(409, "This release version already exists in the project.");
        }
        const item = await DeveloperResource.create({ ...fields, kind, project: project._id, author: req.user._id });
        await developerEvent(req.user._id, project, item, kind, "created");
        return serialize(item, access, req.user._id, true);
    });
    res.status(201).json({ success: true, data });
};

export const updateResource = async (req, res) => {
    const kind = resourceKind(req);
    const fields = resourceFields(kind, req.body);
    const data = await writeDeveloperProject(req, async (access) => {
        const project = access.project;
        const item = await requireResource(project._id, kind, req.params.resourceId);
        if (kind === "release" || !sameId(item.author, req.user._id)) requireManager(access.role);
        if (kind === "release" && fields.version !== item.version &&
            await DeveloperResource.findOne({ kind, project: project._id, version: fields.version })) {
            throw httpError(409, "This release version already exists in the project.");
        }
        const saved = await DeveloperResource.findOneAndUpdate({ _id: item._id }, fields, { returnDocument: "after" });
        await developerEvent(req.user._id, project, saved, kind, "updated");
        return serialize(saved, access, req.user._id, true);
    });
    res.json({ success: true, data });
};

export const deleteResource = async (req, res) => {
    const kind = resourceKind(req);
    await writeDeveloperProject(req, async ({ project, role }) => {
        requireManager(role);
        const item = await requireResource(project._id, kind, req.params.resourceId);
        await DeveloperResource.findOneAndDelete({ _id: item._id });
        await developerEvent(req.user._id, project, item, kind, "deleted");
    });
    res.json({ success: true });
};
