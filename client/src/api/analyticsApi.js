import api from "./axios";

export const getAnalytics = (workspaceId) => {
    return api.get("/analytics", {
        params: workspaceId ? { workspaceId } : {},
    });
};
