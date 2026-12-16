import api from "./axios";

export const globalSearch = (query, workspaceId) => {
    return api.get("/search", {
        params: {
            q: query,
            ...(workspaceId ? { workspaceId } : {}),
        },
    });
};
