import Notification from "../models/Notification.js";
import { usingTransactions } from "./writeConsistency.js";

export async function recordNotification(notification) {
    if (!notification.recipient || !notification.workspace) return;
    try {
        await Notification.create({
            ...notification,
            expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60_000),
        });
    } catch (error) {
        if (usingTransactions()) throw error;
        console.error("Private notification could not be saved.");
    }
}
