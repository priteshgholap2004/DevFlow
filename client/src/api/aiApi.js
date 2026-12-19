import api from "./axios";

export const getAiStatus = () => api.get("/ai/status");

export const draftProjectTasks = (projectId, body) =>
    api.post(`/ai/projects/${projectId}/draft-tasks`, body);

export const summarizeProject = (projectId, body) =>
    api.post(`/ai/projects/${projectId}/summary`, body);

export const draftProjectDoc = (projectId, body) =>
    api.post(`/ai/projects/${projectId}/doc-draft`, body);
