import mongoose from "mongoose";

const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    login: String,
    credential: String,
    expiresAt: Date,
    stateDigest: String,
    stateExpiresAt: Date,
    sessionVersion: Number,
    exchangeDigest: String,
    cleanupAt: { type: Date, required: true },
});

schema.index({ cleanupAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model("GitHubConnection", schema);
