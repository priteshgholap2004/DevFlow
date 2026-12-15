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

export const deleteTask = (id) => {
    return api.delete(`/tasks/${id}`);
};
