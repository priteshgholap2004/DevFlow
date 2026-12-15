import api from "./axios";

export const getWorkspaces = () => {
    return api.get("/workspaces");
};

export const createWorkspace = (data) => {
    return api.post("/workspaces", data);
};

export const updateWorkspace = (id, data) => {
    return api.put(`/workspaces/${id}`, data);
};

export const inviteMember = (workspaceId, data) => {
    return api.post(`/workspaces/${workspaceId}/members`, data);
};

export const updateMemberRole = (workspaceId, userId, role) => {
    return api.put(`/workspaces/${workspaceId}/members/${userId}`, { role });
};

export const removeMember = (workspaceId, userId) => {
    return api.delete(`/workspaces/${workspaceId}/members/${userId}`);
};
