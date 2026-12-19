import mongoose from "mongoose";

const authChallengeSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    digest: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    expiresAt: { type: Date, required: true },
    deleteAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    issuedAt: { type: Date, required: true },
    windowStartedAt: { type: Date, required: true },
    sentCount: { type: Number, required: true },
    attempts: { type: Number, default: 0 },
});

authChallengeSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("AuthChallenge", authChallengeSchema);
