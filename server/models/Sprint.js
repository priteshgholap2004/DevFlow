import mongoose from "mongoose";

const schema = new mongoose.Schema({
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    name: { type: String, required: true },
    goal: { type: String, default: "" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    state: { type: String, enum: ["planned", "active", "completed"], default: "planned" },
    completedAt: { type: Date, default: null },
    reportingStartedAt: Date,
    startingRemainingPoints: Number,
    totals: {
        type: new mongoose.Schema({
            taskCount: Number, completedCount: Number, committedPoints: Number, completedPoints: Number,
        }, { _id: false }),
        default: null,
    },
}, { timestamps: true });

schema.index({ project: 1 }, { unique: true, partialFilterExpression: { state: "active" } });
schema.index({ project: 1, state: 1, startDate: -1, _id: -1 });
schema.index({ project: 1, completedAt: 1 });

export default mongoose.model("Sprint", schema);
