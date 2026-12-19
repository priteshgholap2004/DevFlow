import api from "./axios";

const url = (project, path) => `/projects/${project}/developer/${path}`;

export const readDeveloper = (project, path, signal) => api.get(url(project, path), { signal });
export const addDeveloper = (project, path, data) => api.post(url(project, path), data);
export const saveDeveloper = (project, path, data) => api.put(url(project, path), data);
export const patchDeveloper = (project, path, data) => api.patch(url(project, path), data);
export const deleteDeveloper = (project, path) => api.delete(url(project, path));
