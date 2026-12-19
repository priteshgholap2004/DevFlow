import mongoose from "mongoose";

const schema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    email: { type: String, required: true },
    role: { type: String, enum: ["Admin", "Member"], required: true },
    state: { type: String, enum: ["pending", "accepted", "rejected", "revoked"], default: "pending" },
    digest: { type: String, select: false },
    expiresAt: { type: Date, required: true },
    cleanupAt: { type: Date, required: true },
}, { timestamps: true });

schema.index({ workspace: 1, email: 1 }, { unique: true });
schema.index({ digest: 1 }, { sparse: true });
schema.index({ email: 1, state: 1 });
schema.index({ cleanupAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Invitation", schema);
