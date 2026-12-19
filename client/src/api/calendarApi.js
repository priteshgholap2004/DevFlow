import api from "./axios";

export const getCalendar = (params, signal) => api.get("/calendar", { params, signal });
export const saveCalendarPreferences = (preferences) => api.put("/calendar/preferences", preferences);
export const getTime = (params, signal) => api.get("/calendar/time", { params, signal });
export const startTime = (taskId) => api.post("/calendar/time", { taskId });
export const stopTime = (entryId) => api.patch(`/calendar/time/${entryId}/stop`);
