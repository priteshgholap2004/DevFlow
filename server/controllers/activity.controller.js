import Activity from "../models/Activity.js";
import Workspace from "../models/Workspace.js";

async function buildActivityFilter(userId, entityType) {
    const workspaces = await Workspace.find({
        $or: [{ owner: userId }, { "members.user": userId }],
    }).select("_id");

    const workspaceIds = workspaces.map((w) => w._id);

    const filter = {
        $or: [{ user: userId }, { workspace: { $in: workspaceIds } }],
    };

    if (entityType && entityType !== "all") {
        filter.entityType = entityType;
    }

    return filter;
}

export const getActivities = async (req, res) => {
    try {
        const { entityType = "all", limit = "30", page = "1" } = req.query;
        const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 30, 1), 100);
        const parsedPage = Math.max(parseInt(page, 10) || 1, 1);

        const [filter, allFilter] = await Promise.all([
            buildActivityFilter(req.user._id, entityType),
            buildActivityFilter(req.user._id, "all"),
        ]);

        const [allMatching, unreadCount] = await Promise.all([
            Activity.find(filter)
                .populate("user", "name avatar")
                .sort({ createdAt: -1 }),
            Activity.countDocuments({
                ...allFilter,
                readBy: { $ne: req.user._id },
            }),
        ]);

        const total = allMatching.length;
        const start = (parsedPage - 1) * parsedLimit;
        const sliced = allMatching.slice(start, start + parsedLimit);
        const totalPages = Math.max(1, Math.ceil(total / parsedLimit));

        const formatted = sliced.map((item) => ({
            _id: item._id,
            action: item.action,
            entityType: item.entityType,
            entityId: item.entityId,
            entityName: item.entityName,
            message: item.message,
            user: item.user,
            isRead: item.readBy.some(
                (id) => id.toString() === req.user._id.toString()
            ),
            createdAt: item.createdAt,
        }));

        res.status(200).json({
            success: true,
            unreadCount,
            count: formatted.length,
            pagination: {
                page: parsedPage,
                limit: parsedLimit,
                total,
                totalPages,
                hasMore: parsedPage < totalPages,
            },
            data: formatted,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const markAllActivitiesRead = async (req, res) => {
    try {
        const filter = await buildActivityFilter(req.user._id, "all");

        await Activity.updateMany(filter, {
            $addToSet: { readBy: req.user._id },
        });

        res.status(200).json({
            success: true,
            message: "All notifications marked as read",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
