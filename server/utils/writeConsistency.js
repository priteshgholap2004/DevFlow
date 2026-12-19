import mongoose from "mongoose";
import Project from "../models/Project.js";
import Workspace from "../models/Workspace.js";
import User from "../models/User.js";
import { httpError } from "./httpError.js";

mongoose.set("transactionAsyncLocalStorage", true);

let transactionsEnabled = false;
let pendingWrite = Promise.resolve();

export function enableTransactions() {
    transactionsEnabled = true;
}

export async function consistentWrite(operation) {
    if (transactionsEnabled) return mongoose.connection.transaction(operation);

    // Standalone and demo servers serialize writes within the API process.
    const pending = pendingWrite.then(() => operation());
    pendingWrite = pending.catch(() => {});
    return pending;
}

export const usingTransactions = () => transactionsEnabled;

export function canCascade() {
    return transactionsEnabled || mongoose.connection.readyState === 0;
}

export async function lockActiveAccount(userId) {
    const filter = { _id: userId, deletedAt: null };
    const user = transactionsEnabled
        ? await User.findOneAndUpdate(filter, { $inc: { __v: 1 } }, { timestamps: false }).select("_id")
        : await User.findOne(filter).select("_id");
    if (!user) throw httpError(401, "Sign in again to continue.");
}

export async function lockScope({ workspace, project }, { allowArchived = false } = {}) {
    if (workspace?.archivedAt && !allowArchived) throw httpError(409, "Restore this workspace before changing it.");
    if (!transactionsEnabled) return;
    const model = workspace ? Workspace : Project;
    await model.updateOne({ _id: (workspace || project)._id }, { $inc: { __v: 1 } }, { timestamps: false });
}
