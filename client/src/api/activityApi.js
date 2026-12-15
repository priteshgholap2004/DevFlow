import api from "./axios";

export const getActivities = (params = {}) => {
    return api.get("/activities", { params });
};

export const markAllActivitiesRead = () => {
    return api.patch("/activities/read-all");
};
