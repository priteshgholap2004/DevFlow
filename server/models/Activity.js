import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        workspace: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workspace",
            default: null,
        },
        projectRef: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
        publicDeletion: { type: Boolean, default: false },
        githubDelivery: { type: String, select: false },
        githubDigest: { type: String, select: false },
        analytics: {
            type: new mongoose.Schema({
                transition: { type: String, enum: ["completed", "reopened"] },
                sprint: { type: mongoose.Schema.Types.ObjectId, ref: "Sprint" },
                delta: Number,
            }, { _id: false }),
        },
        action: {
            type: String,
            required: true,
            trim: true,
        },
        entityType: {
            type: String,
            enum: ["project", "task", "workspace", "member", "auth", "sprint", "document", "snippet", "release", "github"],
            required: true,
        },
        entityId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },
        entityName: {
            type: String,
            default: "",
            trim: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],
    },
    {
        timestamps: true,
    }
);

activitySchema.index({ user: 1, createdAt: -1 });
activitySchema.index({ workspace: 1, createdAt: -1 });
activitySchema.index({ projectRef: 1, entityType: 1, createdAt: 1 });
activitySchema.index({ "analytics.sprint": 1, createdAt: 1 }, { sparse: true });
activitySchema.index({ projectRef: 1, githubDelivery: 1 }, { unique: true, partialFilterExpression: { githubDelivery: { $type: "string" } } });
activitySchema.index({ projectRef: 1, githubDigest: 1 }, { unique: true, partialFilterExpression: { githubDigest: { $type: "string" } } });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
