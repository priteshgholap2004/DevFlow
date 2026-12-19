import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
    project: { type: ObjectId, ref: "Project", required: true, unique: true },
    installationId: { type: Number, required: true },
    repositoryId: { type: Number, required: true },
    repositoryPage: { type: Number, required: true },
}, { timestamps: true });

schema.index({ installationId: 1, repositoryId: 1 });
export default mongoose.model("GitHubRepository", schema);
