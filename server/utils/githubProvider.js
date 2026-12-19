import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { httpError } from "./httpError.js";

export const githubDigest = (value) => createHash("sha256").update(value).digest("hex");
export const githubId = (value) => Number.isSafeInteger(value) && value > 0;
export const repositoryName = (value) => typeof value === "string" && /^[\w-]{1,100}\/[\w.-]{1,100}$/.test(value);

export function configureGitHub(env, { production, demo, allowedOrigins }) {
    const { GITHUB_CLIENT_ID: clientId, GITHUB_CLIENT_SECRET: clientSecret, GITHUB_APP_SLUG: slug,
        GITHUB_FRONTEND_ORIGIN: origin, GITHUB_TOKEN_KEY: encodedKey, GITHUB_WEBHOOK_SECRET: webhookSecret } = env;
    if (![clientId, clientSecret, slug, origin, encodedKey, webhookSecret].some(Boolean)) return;
    if (demo) throw new Error("GitHub integration uses persistent mode.");
    if (!clientId || !clientSecret || !/^[a-z0-9-]+$/.test(slug ?? "") ||
        !/^[a-f\d]{64}$/i.test(encodedKey ?? "") || (webhookSecret?.length ?? 0) < 32 || !allowedOrigins.includes(origin)) {
        throw new Error("Provide all GitHub App settings, a 32-byte hex token key, a webhook secret and an allowed frontend origin.");
    }
    const frontend = new URL(origin);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(frontend.hostname);
    if (frontend.protocol !== "https:" && (production || !loopback)) throw new Error("GitHub requires an HTTPS frontend or a local development origin.");
    return { clientId, clientSecret, slug, callback: `${origin}/github/callback`, key: Buffer.from(encodedKey, "hex"), webhookSecret };
}

export function githubVerifier(config, state) {
    return createHmac("sha256", config.key).update("devflow-github-pkce:").update(state).digest("base64url");
}

export function authUrl(config, state) {
    const url = new URL("https://github.com/login/oauth/authorize");
    url.search = new URLSearchParams({
        client_id: config.clientId, redirect_uri: config.callback, state,
        code_challenge: createHash("sha256").update(githubVerifier(config, state)).digest("base64url"),
        code_challenge_method: "S256",
    });
    return String(url);
}

export function sealCredential(key, token, user) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from(String(user)));
    const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
    return [iv, cipher.getAuthTag(), ciphertext].map((value) => value.toString("base64url")).join(".");
}

export function openCredential(key, credential, user) {
    try {
        const [iv, tag, ciphertext] = credential.split(".").map((value) => Buffer.from(value, "base64url"));
        const decipher = createDecipheriv("aes-256-gcm", key, iv);
        decipher.setAAD(Buffer.from(String(user)));
        decipher.setAuthTag(tag);
        return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    } catch {
        throw httpError(409, "Reconnect your GitHub account.");
    }
}

export function validGitHubSignature(secret, raw, header) {
    if (!Buffer.isBuffer(raw) || typeof header !== "string" || !/^sha256=[a-f0-9]{64}$/i.test(header)) return false;
    return timingSafeEqual(createHmac("sha256", secret).update(raw).digest(), Buffer.from(header.slice(7), "hex"));
}

export function createGitHubProvider(fetcher = fetch) {
    async function request(url, options) {
        let response;
        try {
            response = await fetcher(url, { ...options, redirect: "error", signal: AbortSignal.timeout(10_000) });
        } catch {
            throw httpError(503, "GitHub is temporarily unavailable.");
        }
        if (response.status === 429 || response.headers.get("x-ratelimit-remaining") === "0") throw httpError(429, "GitHub rate limit reached. Try again later.");
        if (response.status === 401) throw httpError(409, "Reconnect your GitHub account.");
        if ([403, 404].includes(response.status)) throw httpError(403, "GitHub did not grant access to this resource.");
        if (!response.ok) throw httpError(502, "GitHub could not complete the request.");
        try { return await response.json(); }
        catch { throw httpError(502, "GitHub returned an invalid response."); }
    }
    return {
        get(path, token, query = {}) {
            const url = new URL(`https://api.github.com${path}`);
            url.search = new URLSearchParams(query);
            return request(url, { headers: {
                Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`,
                "X-GitHub-Api-Version": "2026-03-10", "User-Agent": "DevFlow",
            } });
        },
        exchange(config, code, state) {
            return request("https://github.com/login/oauth/access_token", {
                method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret,
                    code, redirect_uri: config.callback, code_verifier: githubVerifier(config, state) }),
            });
        },
    };
}
