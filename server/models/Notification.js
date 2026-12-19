import mongoose from "mongoose";

const schema = new mongoose.Schema({
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", default: null },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    invitation: { type: mongoose.Schema.Types.ObjectId, ref: "Invitation", default: null },
    kind: { type: String, required: true, enum: ["assignment", "mention", "invitation", "ownership", "reminder"] },
    reminderDay: { type: String },
    message: { type: String, required: true },
    readAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
}, { timestamps: true });

schema.index({ recipient: 1, createdAt: -1 });
schema.index({ recipient: 1, readAt: 1 });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
schema.index({ recipient: 1, reminderDay: 1, task: 1 }, {
    unique: true, partialFilterExpression: { kind: "reminder" },
});

export default mongoose.model("Notification", schema);
