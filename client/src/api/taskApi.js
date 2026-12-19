import api from "./axios";

export const getTasks = (params = {}) => {
    return api.get("/tasks", { params });
};

export const getTasksByProject = (projectId) => {
    return api.get(`/projects/${projectId}/tasks`);
};

export const createTask = (taskData) => {
    return api.post("/tasks", taskData);
};

export const updateTask = (id, taskData) => {
    return api.put(`/tasks/${id}`, taskData);
};

export const getTask = (id) => api.get(`/tasks/${id}`);
export const moveTask = (id, status, before) => api.patch(`/tasks/${id}/position`, { status, before });
export const bulkUpdateTasks = (ids, changes) => api.patch("/tasks/bulk", { ids, changes });
export const saveChecklist = (id, items) => api.put(`/tasks/${id}/checklist`, { items });
export const addTaskComment = (id, data) => api.post(`/tasks/${id}/comments`, data);
export const deleteTaskComment = (id, commentId) => api.delete(`/tasks/${id}/comments/${commentId}`);
export const uploadTaskAttachment = (id, data) => api.post(`/tasks/${id}/attachments`, data);
export const downloadTaskAttachment = (id, attachmentId) => api.get(`/tasks/${id}/attachments/${attachmentId}`, { responseType: "blob" });
export const deleteTaskAttachment = (id, attachmentId) => api.delete(`/tasks/${id}/attachments/${attachmentId}`);

export const deleteTask = (id) => {
    return api.delete(`/tasks/${id}`);
};
