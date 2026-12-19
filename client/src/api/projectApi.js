import api from "./axios";

export const getProjects = (workspaceId, archive = "active") => {
    return api.get("/projects", {
        params: { workspaceId, archive },
    });
};

export const getProjectById = (id) => {
    return api.get(`/projects/${id}`);
};

export const createProject = (projectData) => {
    return api.post("/projects", projectData);
};

export const updateProject = (id, projectData) => {
    return api.put(`/projects/${id}`, projectData);
};

export const setProjectArchive = (id, archived) => api.patch(`/projects/${id}/archive`, { archived });
export const cloneProjectTemplate = (id, data) => api.post(`/projects/${id}/from-template`, data);

export const deleteProject = (id) => {
    return api.delete(`/projects/${id}`);
};
