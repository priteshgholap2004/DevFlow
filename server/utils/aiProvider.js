import { httpError } from "./httpError.js";

let customProvider = null;

export function setTestAiProvider(providerFn) {
    customProvider = providerFn;
}

export function resetTestAiProvider() {
    customProvider = null;
}

export function getAiStatus() {
    if (customProvider) {
        return { enabled: true, provider: "mock-test" };
    }
    const url = process.env.AI_PROVIDER_URL?.trim();
    const key = process.env.AI_PROVIDER_KEY?.trim();
    if (url && key && url.startsWith("https://")) {
        return {
            enabled: true,
            provider: process.env.AI_PROVIDER_MODEL?.trim() || "configured-relay",
        };
    }
    return { enabled: false, provider: null };
}

export async function invokeAiProvider(kind, payload) {
    if (customProvider) {
        return customProvider(kind, payload);
    }

    const status = getAiStatus();
    if (!status.enabled) {
        throw httpError(
            503,
            "Optional AI assistant is not configured on this server."
        );
    }

    const url = process.env.AI_PROVIDER_URL.trim();
    const key = process.env.AI_PROVIDER_KEY.trim();
    const model = process.env.AI_PROVIDER_MODEL?.trim() || "default";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
                model,
                kind,
                input: payload,
            }),
            signal: controller.signal,
        });

        if (!res.ok) {
            throw httpError(502, "AI provider returned an error.");
        }

        const data = await res.json();
        return data;
    } catch (error) {
        if (error.status) throw error;
        throw httpError(502, "Unable to reach AI provider.");
    } finally {
        clearTimeout(timeout);
    }
}

export function sanitizeDraftTasks(rawDrafts) {
    if (!Array.isArray(rawDrafts)) return [];
    const allowedPriorities = new Set(["low", "medium", "high"]);

    return rawDrafts
        .slice(0, 8)
        .map((item) => {
            const title =
                typeof item?.title === "string"
                    ? item.title.trim().slice(0, 120)
                    : "";
            if (!title) return null;

            const description =
                typeof item?.description === "string"
                    ? item.description.trim().slice(0, 500)
                    : "";

            const priority = allowedPriorities.has(item?.priority)
                ? item.priority
                : "medium";

            const subtasks = Array.isArray(item?.subtasks)
                ? item.subtasks
                      .filter((s) => typeof s === "string" && s.trim())
                      .slice(0, 5)
                      .map((s) => s.trim().slice(0, 120))
                : [];

            return { title, description, priority, subtasks };
        })
        .filter(Boolean);
}
