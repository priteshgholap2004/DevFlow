import { randomBytes } from "node:crypto";
import GitHubConnection from "../models/GitHubConnection.js";
import User from "../models/User.js";
import { authUrl, githubDigest, openCredential, sealCredential } from "../utils/githubProvider.js";
import { httpError } from "../utils/httpError.js";
import { consistentWrite, lockActiveAccount } from "../utils/writeConsistency.js";

export function requireGitHub(req) {
    const config = req.app.locals.gitHub;
    if (!config) throw httpError(503, "GitHub integration is unconfigured.");
    return config;
}

export async function requireGitHubToken(req) {
    const config = requireGitHub(req);
    const record = await GitHubConnection.findOne({ user: req.user._id, expiresAt: { $gt: new Date() } });
    if (!record?.credential) throw httpError(409, "Connect your GitHub account to continue.");
    return openCredential(config.key, record.credential, req.user._id);
}

export const githubStatus = async (req, res) => {
    const config = req.app.locals.gitHub;
    const record = await GitHubConnection.findOne({ user: req.user._id, expiresAt: { $gt: new Date() } }).select("login expiresAt");
    res.json({ success: true, data: {
        enabled: Boolean(config), login: record?.login ?? null, expiresAt: record?.expiresAt ?? null,
        installUrl: config ? `https://github.com/apps/${config.slug}/installations/new` : null,
    } });
};

export const beginGitHubConnection = async (req, res) => {
    const config = requireGitHub(req);
    const user = req.user._id;
    const state = randomBytes(32).toString("base64url");
    await consistentWrite(async () => {
        await lockActiveAccount(user);
        const record = await GitHubConnection.findOne({ user }).select("expiresAt");
        const stateExpiresAt = new Date(Date.now() + 10 * 60_000);
        const expiry = Math.max(stateExpiresAt.getTime() + 60_000, record?.expiresAt?.getTime() ?? 0);
        const fields = {
            stateDigest: githubDigest(state), stateExpiresAt, sessionVersion: req.user.sessionVersion ?? 0,
            exchangeDigest: null, cleanupAt: new Date(expiry),
        };
        if (record) await GitHubConnection.findOneAndUpdate({ user }, fields);
        else await GitHubConnection.create({ ...fields, user });
    });
    res.json({ success: true, data: { url: authUrl(config, state) } });
};

export const finishGitHubConnection = async (req, res) => {
    const config = requireGitHub(req);
    const { state, code } = req.body ?? {};
    if (typeof state !== "string" || !/^[\w-]{43}$/.test(state) ||
        typeof code !== "string" || !/^[\w-]{1,200}$/.test(code)) throw httpError(400, "Invalid GitHub authorization.");
    const user = req.user._id;
    const sessionVersion = req.user.sessionVersion ?? 0;
    const digest = githubDigest(state);
    const consumed = await GitHubConnection.findOneAndUpdate({
        user, stateDigest: digest, stateExpiresAt: { $gt: new Date() }, sessionVersion,
    }, { stateDigest: null, stateExpiresAt: null, exchangeDigest: digest });
    if (!consumed) throw httpError(409, "GitHub authorization expired or was already used. Start again.");
    const provider = req.app.locals.gitHubProvider;
    const tokenResponse = await provider.exchange(config, code, state);
    const { access_token: token, expires_in: lifetime } = tokenResponse;
    if (typeof token !== "string" || !token || token.length > 2048 || !Number.isSafeInteger(lifetime) || lifetime < 1) {
        throw httpError(409, "GitHub authorization failed. Enable expiring user tokens in the GitHub App and try again.");
    }
    const account = await provider.get("/user", token);
    if (typeof account.login !== "string" || !/^[\w-]{1,100}$/.test(account.login)) throw httpError(502, "GitHub returned an invalid account.");
    const expiresAt = new Date(Date.now() + Math.min(lifetime, 8 * 3600) * 1000);
    await consistentWrite(async () => {
        await lockActiveAccount(user);
        const current = await User.findById(user).select("sessionVersion");
        if ((current.sessionVersion ?? 0) !== sessionVersion) throw httpError(409, "DevFlow session changed. Start again.");
        const saved = await GitHubConnection.findOneAndUpdate({ user, exchangeDigest: digest }, {
            exchangeDigest: null, login: account.login, credential: sealCredential(config.key, token, user), expiresAt, cleanupAt: expiresAt,
        });
        if (!saved) throw httpError(409, "GitHub authorization was interrupted. Start again.");
    });
    res.json({ success: true, data: { login: account.login, expiresAt } });
};

export const disconnectGitHub = async (req, res) => {
    await consistentWrite(async () => {
        await lockActiveAccount(req.user._id);
        await GitHubConnection.deleteMany({ user: req.user._id });
    });
    res.json({ success: true });
};
