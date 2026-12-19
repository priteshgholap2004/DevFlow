import Activity from "../models/Activity.js";

export async function recordActivity({
    user,
    workspace = null,
    projectRef = null,
    publicDeletion = false,
    action,
    entityType,
    entityId = null,
    entityName = "",
    message,
    analytics,
    createdAt,
}) {
    try {
        await Activity.create({
            user,
            workspace,
            projectRef,
            publicDeletion,
            action,
            entityType,
            entityId,
            entityName,
            message,
            analytics,
            createdAt,
            readBy: [],
        });
    } catch (error) {
        if (Activity.db.readyState === 1 && Activity.base.transactionAsyncLocalStorage?.getStore()) throw error;
        console.error("Failed to record activity.");
    }
}
