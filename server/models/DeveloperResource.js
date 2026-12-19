import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
    project: { type: ObjectId, ref: "Project", required: true },
    author: { type: ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["document", "snippet", "release"], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    language: { type: String },
    version: { type: String },
    releaseDate: { type: Date },
}, { timestamps: true });

schema.index({ project: 1, kind: 1, updatedAt: -1, _id: -1 });
schema.index({ project: 1, kind: 1, releaseDate: -1, _id: -1 });
schema.index({ project: 1, version: 1 }, { unique: true, partialFilterExpression: { kind: "release" } });

export default mongoose.model("DeveloperResource", schema);
