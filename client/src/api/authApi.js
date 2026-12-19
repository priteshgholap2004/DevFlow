import api from "./axios";

export const registerUser = (data) => api.post("/auth/register", data);
export const resendRegistration = (data) => api.post("/auth/register/resend", data);
export const verifyRegistration = (data) => api.post("/auth/register/verify", data);
export const loginUser = (data) => api.post("/auth/login", data);
export const getCurrentUser = () => api.get("/auth/me");
export const updateProfile = (data) => api.put("/auth/profile", data);
export const updatePassword = (data) => api.put("/auth/password", data);
export const requestPasswordReset = (data) => api.post("/auth/password/forgot", data);
export const resetPassword = (data) => api.post("/auth/password/reset", data);
export const requestEmailChange = (data) => api.post("/auth/email/change", data);
export const verifyEmailChange = (data) => api.post("/auth/email/verify", data);
export const uploadAvatar = (image) => api.put("/auth/avatar", { image });
export const deleteAccount = (data) => api.post("/auth/account/delete", data);
