import { isIP } from "node:net";

export function parseAllowedOrigins(value) {
    return (value ?? "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173")
        .split(",").map((origin) => origin.trim()).filter(Boolean);
}

export function readRuntimeConfig(env) {
    const production = env.NODE_ENV === "production";
    const demo = env.DEVFLOW_DEMO === "true";
    const secret = env.JWT_SECRET?.trim();
    if (!secret || secret.length < 32 || new Set(secret).size < 12 ||
        /change.?me|change.?this|replace|placeholder|example|default|password|devflow/i.test(secret)) {
        throw new Error("JWT_SECRET must be a random secret of at least 32 characters.");
    }
    const challengeSecret = env.AUTH_CHALLENGE_SECRET?.trim();
    if (challengeSecret && (challengeSecret.length < 32 || new Set(challengeSecret).size < 12)) {
        throw new Error("AUTH_CHALLENGE_SECRET must be a random secret of at least 32 characters.");
    }
    if (demo && (production || env.MONGODB_URI)) throw new Error("Demo mode requires a non-production environment without MONGODB_URI.");
    if (!demo && !/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI ?? "")) throw new Error("A valid MONGODB_URI is required.");
    const allowedOrigins = parseAllowedOrigins(env.CORS_ORIGIN);
    if ((production && !env.CORS_ORIGIN) || !allowedOrigins.length || allowedOrigins.some((origin) => {
        try {
            const url = new URL(origin);
            return !["http:", "https:"].includes(url.protocol) || url.origin !== origin;
        } catch {
            return true;
        }
    })) throw new Error("CORS_ORIGIN must list valid HTTP or HTTPS origins.");
    const port = Number(env.PORT ?? 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be between 1 and 65535.");
    const trustProxy = (env.TRUST_PROXY ?? "").split(",").map((value) => value.trim()).filter(Boolean);
    if (trustProxy.some((value) => !isIP(value) && !["loopback", "linklocal", "uniquelocal"].includes(value))) {
        throw new Error("TRUST_PROXY must list trusted proxy IP addresses or supported local ranges.");
    }
    const invitationOrigin = env.INVITATION_PUBLIC_ORIGIN?.trim() || undefined;
    if (invitationOrigin) {
        try {
            const url = new URL(invitationOrigin);
            const local = !production && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
            if (url.origin !== invitationOrigin || (url.protocol !== "https:" && !(local && url.protocol === "http:"))) {
                throw new Error();
            }
        } catch {
            throw new Error("INVITATION_PUBLIC_ORIGIN must be a valid HTTPS origin or a local development origin.");
        }
    }
    return { production, demo, allowedOrigins, port, invitationOrigin, trustProxy: trustProxy.length ? trustProxy : false };
}
