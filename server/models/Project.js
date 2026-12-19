import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        workspace: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workspace",
            default: null,
        },

        status: {
            type: String,
            enum: ["Active", "Review", "Completed"],
            default: "Active",
        },

        dueDate: {
            type: Date,
            required: true,
        },

        startDate: { type: Date, default: null },
        category: { type: String, default: "" },
        tags: { type: [String], default: [] },
        visibility: { type: String, enum: ["workspace", "restricted"], default: "workspace" },
        projectMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        archivedAt: { type: Date, default: null },
        templateName: { type: String, default: "" },
        milestones: {
            type: [{
                _id: false,
                title: String,
                dueDate: Date,
                done: Boolean,
            }],
            default: [],
        },

        progress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        tasks: {
            type: Number,
            default: 0,
            min: 0,
        },

        members: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

projectSchema.index({ workspace: 1, archivedAt: 1, createdAt: -1 });
projectSchema.index({ workspace: 1, owner: 1 });

const Project = mongoose.model("Project", projectSchema);

export default Project;