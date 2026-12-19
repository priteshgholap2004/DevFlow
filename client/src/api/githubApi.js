import api from "./axios";

const path = (value) => `/github/${value}`;
export const readGitHub = (value, signal) => api.get(path(value), { signal });
export const postGitHub = (value, body) => api.post(path(value), body);
export const putGitHub = (value, body) => api.put(path(value), body);
export const deleteGitHub = (value) => api.delete(path(value));
