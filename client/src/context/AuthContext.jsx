import { useEffect, useState } from "react";
import { getCurrentUser } from "../api/authApi";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionError, setSessionError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        const token = localStorage.getItem("token");
        const onExpiry = () => {
            setUser(null);
            setSessionError(false);
        };
        const onStorage = (event) => {
            if (event.key !== "token" && event.key !== null) return;
            onExpiry();
            setLoading(true);
            setAttempt((previous) => previous + 1);
        };
        window.addEventListener("devflow:session-expired", onExpiry);
        window.addEventListener("storage", onStorage);

        async function restore() {
            try {
                if (!token) return;
                const response = await getCurrentUser();
                if (active && localStorage.getItem("token") === token) {
                    setUser(response.data.data);
                }
            } catch (error) {
                if (active && error.response?.status !== 401 && localStorage.getItem("token") === token) {
                    setSessionError(true);
                }
            } finally {
                if (active) setLoading(false);
            }
        }
        restore();
        return () => {
            active = false;
            window.removeEventListener("devflow:session-expired", onExpiry);
            window.removeEventListener("storage", onStorage);
        };
    }, [attempt]);

    const retrySession = () => {
        setSessionError(false);
        setLoading(true);
        setAttempt((previous) => previous + 1);
    };
    const login = (userData, token) => {
        localStorage.setItem("token", token);
        setSessionError(false);
        setUser(userData);
    };
    const logout = () => {
        localStorage.removeItem("token");
        setSessionError(false);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{
            user, loading, sessionError, retrySession, login, logout,
            updateUser: setUser, isAuthenticated: !!user,
        }}>
            {children}
        </AuthContext.Provider>
    );
}
