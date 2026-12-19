import validator from "validator";
import { httpError } from "./httpError.js";
import { CODE_MINUTES } from "./authChallenges.js";

export function configureMailRelay(env) {
    const { MAIL_RELAY_URL: url, MAIL_RELAY_TOKEN: token, MAIL_FROM: from } = env;
    if (!url && !token && !from) return undefined;
    let endpoint;
    try {
        endpoint = new URL(url);
    } catch {
        throw new Error("MAIL_RELAY_URL must be an HTTPS URL.");
    }
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || !token || !from || !validator.isEmail(from)) {
        throw new Error("Set an HTTPS MAIL_RELAY_URL, MAIL_RELAY_TOKEN, and valid MAIL_FROM together.");
    }
    return async ({ to, subject, text }) => {
        const response = await fetch(endpoint, {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(8_000),
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ from, to, subject, text }),
        });
        await response.body?.cancel();
        if (!response.ok) throw httpError(502, "Email could not be sent.");
    };
}

export function sendCode(sendMail, to, code, action) {
    return sendMail({
        to,
        subject: `DevFlow: ${action}`,
        text: `Your code to ${action.toLowerCase()} is ${code}. It expires in ${CODE_MINUTES} minutes. If you did not request it, you can ignore this email.`,
    });
}
