import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import AuthChallenge from "../models/AuthChallenge.js";
import { consistentWrite } from "./writeConsistency.js";

export const CODE_MINUTES = 10;
const codeLifetime = CODE_MINUTES * 60_000;
const resendDelay = 60_000;
const sendWindow = 15 * 60_000;
const maxSends = 4;
const maxAttempts = 5;

function digestCode({ key, nonce, code }) {
    const keyMaterial = process.env.AUTH_CHALLENGE_SECRET?.trim() || process.env.JWT_SECRET;
    return createHmac("sha256", keyMaterial).update(JSON.stringify(["devflow-email-code:v1", key, nonce, code])).digest();
}

export async function issueChallenge(key, payload, now = new Date()) {
    return consistentWrite(async () => {
        const existing = await AuthChallenge.findOne({ key });
        const sameWindow = existing && now - existing.windowStartedAt < sendWindow;
        if (existing && (now - existing.issuedAt < resendDelay || (sameWindow && existing.sentCount >= maxSends))) return null;

        const code = String(randomInt(100_000_000)).padStart(8, "0");
        const nonce = randomUUID();
        const digest = digestCode({ key, nonce, code }).toString("hex");
        const windowStartedAt = sameWindow ? existing.windowStartedAt : now;
        const expiresAt = new Date(now.getTime() + codeLifetime);
        const fields = {
            digest, payload: { ...payload, nonce }, expiresAt,
            deleteAt: new Date(Math.max(expiresAt.getTime(), windowStartedAt.getTime() + sendWindow)),
            consumedAt: null, attempts: 0, issuedAt: now, windowStartedAt,
            sentCount: sameWindow ? existing.sentCount + 1 : 1,
        };
        const challenge = existing
            ? await AuthChallenge.findOneAndUpdate({ _id: existing._id }, fields, { returnDocument: "after" })
            : await AuthChallenge.create({ key, ...fields });
        return { code, challenge };
    });
}

export async function useChallenge(key, code, action, now = new Date()) {
    return consistentWrite(async () => {
        const stored = await AuthChallenge.findOne({ key });
        if (!stored || stored.consumedAt || stored.expiresAt <= now || stored.attempts >= maxAttempts) return null;
        const claim = { _id: stored._id, digest: stored.digest, consumedAt: null, attempts: stored.attempts };
        const expected = Buffer.from(stored.digest, "hex");
        const received = digestCode({ key, nonce: stored.payload.nonce, code });
        if (!timingSafeEqual(expected, received)) {
            await AuthChallenge.findOneAndUpdate(claim, { attempts: stored.attempts + 1 });
            return null;
        }
        const claimed = await AuthChallenge.findOneAndUpdate(claim, { consumedAt: now, payload: {} });
        return claimed ? action(stored.payload) : null;
    });
}
