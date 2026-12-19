import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
    user: { type: ObjectId, ref: "User", required: true },
    task: { type: ObjectId, ref: "Task", required: true },
    startedAt: { type: Date, required: true },
    stoppedAt: { type: Date, default: null },
});

schema.index({ user: 1 }, { unique: true, partialFilterExpression: { stoppedAt: null } });
schema.index({ user: 1, startedAt: -1, _id: -1 });
schema.index({ user: 1, task: 1, startedAt: -1, _id: -1 });

export default mongoose.model("TimeEntry", schema);
