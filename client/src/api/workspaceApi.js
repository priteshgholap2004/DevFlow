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
    return api.post(`/workspaces/${workspaceId}/invitations`, data);
};

export const updateMemberRole = (workspaceId, userId, role) => {
    return api.put(`/workspaces/${workspaceId}/members/${userId}`, { role });
};

export const removeMember = (workspaceId, userId) => {
    return api.delete(`/workspaces/${workspaceId}/members/${userId}`);
};

export const getWorkspaceWorkload = (id) => api.get(`/workspaces/${id}/workload`);
export const setWorkspaceArchive = (id, archived) => api.patch(`/workspaces/${id}/archive`, { archived });
export const deleteWorkspace = (id, data) => api.post(`/workspaces/${id}/delete`, data);
export const transferWorkspace = (id, data) => api.post(`/workspaces/${id}/transfer`, data);
export const getWorkspaceInvitations = (id) => api.get(`/workspaces/${id}/invitations`);
export const revokeInvitation = (id, invitationId) => api.delete(`/workspaces/${id}/invitations/${invitationId}`);
export const getIncomingInvitations = () => api.get("/workspaces/invitations/inbox");
export const respondToInvitation = (id, response) => api.patch(`/workspaces/invitations/${id}/respond`, { response });
export const respondToInvitationLink = (token, response) => api.post("/workspaces/invitations/redeem", { token, response });
