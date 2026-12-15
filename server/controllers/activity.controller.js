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
        const { entityType = "all", limit = "30" } = req.query;
        const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 30, 1), 100);

        const filter = await buildActivityFilter(req.user._id, entityType);

        const [activities, unreadCount] = await Promise.all([
            Activity.find(filter)
                .populate("user", "name avatar")
                .sort({ createdAt: -1 })
                .limit(parsedLimit),
            Activity.countDocuments({
                ...(await buildActivityFilter(req.user._id, "all")),
                readBy: { $ne: req.user._id },
            }),
        ]);

        const formatted = activities.map((item) => ({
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
