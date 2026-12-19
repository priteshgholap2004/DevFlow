import Activity from "../models/Activity.js";
import { buildActivityScopeFilter } from "../utils/workspaceAccess.js";
import { httpError } from "../utils/httpError.js";

export const getActivities = async (req, res) => {
    const { entityType = "all", limit = "30", page = "1", workspaceId } = req.query;
    if (!["all", "project", "task", "workspace", "member", "auth", "sprint", "document", "snippet", "release", "github"].includes(entityType) ||
        [limit, page].some((value) => typeof value !== "string" || !/^\d{1,6}$/.test(value) || Number(value) < 1)) {
        throw httpError(400, "Invalid activity filters.");
    }
    const parsedLimit = Math.min(Number(limit), 100);
    const parsedPage = Number(page);
    const scope = await buildActivityScopeFilter(req.user._id, workspaceId);
    const filter = entityType === "all" ? scope : { ...scope, entityType };
    const [items, total, unreadCount] = await Promise.all([
        Activity.find(filter).populate("user", "name avatar").sort({ createdAt: -1, _id: -1 })
            .skip((parsedPage - 1) * parsedLimit).limit(parsedLimit),
        Activity.countDocuments(filter),
        Activity.countDocuments({ ...scope, readBy: { $ne: req.user._id } }),
    ]);
    const data = items.map((item) => ({
        _id: item._id, action: item.action, entityType: item.entityType, entityId: item.entityId,
        entityName: item.entityName, message: item.message,
        user: item.entityType === "github" && item.action === "received" ? { name: "GitHub" } : item.user, createdAt: item.createdAt,
        isRead: item.readBy.some((id) => String(id) === String(req.user._id)),
    }));
    const totalPages = Math.max(1, Math.ceil(total / parsedLimit));
    res.json({
        success: true, unreadCount, count: data.length,
        pagination: { page: parsedPage, limit: parsedLimit, total, totalPages, hasMore: parsedPage < totalPages },
        data,
    });
};

export const markAllActivitiesRead = async (req, res) => {
    const filter = await buildActivityScopeFilter(req.user._id, req.query.workspaceId);
    await Activity.updateMany(filter, { $addToSet: { readBy: req.user._id } });
    res.json({ success: true, message: "All notifications marked as read" });
};
