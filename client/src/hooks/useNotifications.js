import { useEffect, useState } from "react";
import { getNotifications, listenForNotifications, markNotificationsRead } from "../api/notificationApi";

export default function useNotifications(userId) {
    const [state, setState] = useState(null);
    const inbox = state && state.userId === userId ? state.inbox : { data: [], unreadCount: 0 };
    async function refresh() {
        const token = localStorage.getItem("token");
        const response = await getNotifications();
        if (token === localStorage.getItem("token")) setState({ userId, inbox: response.data });
    }
    async function readAll() {
        await markNotificationsRead();
        await refresh();
    }

    useEffect(() => {
        if (!userId) return;
        const controller = new AbortController();
        const { signal } = controller;
        let generation = 0;

        async function sync() {
            const next = ++generation;
            const token = localStorage.getItem("token");
            try {
                const response = await getNotifications();
                if (!signal.aborted && next === generation && token === localStorage.getItem("token")) setState({ userId, inbox: response.data });
            } catch {
                // A disconnected client retries using the durable inbox.
            }
        }

        async function connect() {
            let backoff = 1000;
            void sync();
            while (!signal.aborted && localStorage.getItem("token")) {
                try {
                    await listenForNotifications(signal, () => { backoff = 1000; void sync(); });
                } catch {
                    if (!signal.aborted) void sync();
                }
                if (!signal.aborted) await new Promise((resolve) => setTimeout(resolve, backoff));
                backoff = Math.min(backoff * 2, 10000);
            }
        }
        void connect();
        return () => controller.abort();
    }, [userId]);

    return { inbox, refresh, readAll };
}
