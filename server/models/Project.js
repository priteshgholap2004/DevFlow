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

const Project = mongoose.model("Project", projectSchema);

export default Project;