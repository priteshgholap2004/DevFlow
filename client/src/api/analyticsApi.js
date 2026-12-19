import api from "./axios";

function cleanParams(params = {}) {
    const cleaned = {};
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== "") {
            cleaned[key] = value;
        }
    }
    return cleaned;
}

export const getAnalytics = (workspaceId) => {
    return api.get("/analytics", {
        params: workspaceId ? { workspaceId } : {},
    });
};

export const getAnalyticsReport = (params = {}) => {
    return api.get("/analytics/report", {
        params: cleanParams(params),
    });
};

export const exportAnalyticsReport = (format, params = {}) => {
    return api.get("/analytics/report/export", {
        params: cleanParams({ ...params, format }),
        responseType: "blob",
    });
};
