import api from "./axios";

export const getDashboardSummary = (workspaceId) => {
    return api.get("/dashboard/summary", {
        params: workspaceId ? { workspaceId } : {},
    });
};
