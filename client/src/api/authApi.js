import api from "./axios";

export const registerUser = (userData) => {
    return api.post("/auth/register", userData);
};

export const loginUser = (userData) => {
    return api.post("/auth/login", userData);
};

export const getCurrentUser = () => {
    return api.get("/auth/me");
};

export const updateProfile = (profileData) => {
    return api.put("/auth/profile", profileData);
};

export const updatePassword = (passwordData) => {
    return api.put("/auth/password", passwordData);
};
