import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            default: "",
            trim: true,
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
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

        assignee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        status: {
            type: String,
            enum: ["Todo", "In Progress", "Review", "Done"],
            default: "Todo",
        },

        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium",
        },

        position: { type: Number, default: null },
        kind: { type: String, enum: ["task", "bug"], default: "task" },
        storyPoints: { type: Number, default: null, min: 0, max: 100, validate: (value) => value == null || Number.isInteger(value) },
        sprint: { type: mongoose.Schema.Types.ObjectId, ref: "Sprint", default: null },
        githubSource: { type: String, select: false },
        githubReference: {
            type: new mongoose.Schema({
                repositoryId: Number, kind: { type: String, enum: ["issue", "pull"] }, number: Number,
            }, { _id: false }),
            select: false,
        },
        labels: { type: [String], default: [] },
        parent: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
        dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: "Task" }],
        checklist: { type: [mongoose.Schema.Types.Mixed], default: [] },
        comments: { type: [mongoose.Schema.Types.Mixed], default: [] },
        history: { type: [mongoose.Schema.Types.Mixed], default: [] },
        attachments: { type: [mongoose.Schema.Types.Mixed], default: [], select: false },

        completedAt: { type: Date, default: null },

        dueDate: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

taskSchema.index({ project: 1, assignee: 1 });
taskSchema.index({ project: 1, status: 1, position: 1 });
taskSchema.index({ project: 1, parent: 1 });
taskSchema.index({ project: 1, dueDate: 1 });
taskSchema.index({ project: 1, sprint: 1, status: 1 });
taskSchema.index({ project: 1, kind: 1, createdAt: -1 });
taskSchema.index({ project: 1, githubSource: 1 }, { unique: true, partialFilterExpression: { githubSource: { $type: "string" } } });
taskSchema.index({ assignee: 1, dueDate: 1 });
taskSchema.index({ owner: 1, project: 1 });
taskSchema.index({ owner: 1, status: 1, dueDate: 1 });

const Task = mongoose.model("Task", taskSchema);

export default Task;
