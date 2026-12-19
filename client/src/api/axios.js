import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token && !["/auth/login", "/auth/register", "/auth/register/resend", "/auth/register/verify", "/auth/password/forgot", "/auth/password/reset", "/health"].includes(config.url)) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const token = localStorage.getItem("token");
        if (error.response?.status === 401 && token &&
            error.config?.headers?.Authorization === `Bearer ${token}`) {
            localStorage.removeItem("token");
            window.dispatchEvent(new Event("devflow:session-expired"));
        }

        return Promise.reject(error);
    }
);

export default api;
