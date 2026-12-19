import api from "./axios";

export const getNotifications = () => api.get("/notifications");
export const markNotificationsRead = () => api.patch("/notifications/read-all");

export async function listenForNotifications(signal, onSync) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const response = await fetch(api.getUri({ url: "/notifications/stream" }), {
        headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
        signal,
    });
    if (!response.ok || !response.body || !response.headers.get("content-type")?.startsWith("text/event-stream")) {
        throw new Error("Notification stream unavailable.");
    }
    const stream = response.body.pipeThrough(new TextDecoderStream());
    let buffer = "";
    for await (const chunk of stream) {
        buffer += chunk;
        const frames = buffer.split("\n\n");
        buffer = frames.pop();
        for (const frame of frames) {
            if (frame.startsWith("event: sync\n")) onSync();
        }
    }
}
