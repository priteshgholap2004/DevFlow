import Activity from "../models/Activity.js";

export async function recordActivity({
    user,
    workspace = null,
    action,
    entityType,
    entityId = null,
    entityName = "",
    message,
}) {
    try {
        await Activity.create({
            user,
            workspace,
            action,
            entityType,
            entityId,
            entityName,
            message,
            readBy: [],
        });
    } catch (error) {
        console.error("Failed to record activity:", error.message);
    }
}
