import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { loginUser } from "../api/authApi";
import { useAuth } from "../hooks/useAuth";
import AuthLayout from "../layouts/AuthLayout";

function Login() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const destination = () => state?.returnTo === "/invitations" || sessionStorage.getItem("workspaceInvitation") ? "/invitations" : "/dashboard";
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [demoAvailable, setDemoAvailable] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        api.get("/health", { signal: controller.signal })
            .then(({ data }) => setDemoAvailable(data.demo === true))
            .catch(() => {});
        return () => controller.abort();
    }, []);

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
        if (error) setError("");
    };

    const performLogin = async (email, password) => {
        try {
            setLoading(true);
            setError("");

            const response = await loginUser({ email, password });
            login(response.data.data, response.data.token);
            navigate(destination());
        } catch (err) {
            if (!err.response) {
                setError(
                    "Cannot reach the DevFlow server. Check your connection and try again."
                );
            } else {
                setError(err.response?.data?.message || "Login failed.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.email.trim() || !formData.password) {
            setError("Email and password are required.");
            return;
        }

        await performLogin(formData.email.trim(), formData.password);
    };

    const handleDemoLogin = async () => {
        await performLogin("emma@devflow.io", "password123");
    };

    return (
        <AuthLayout
            title="Sign In"
            subtitle="Continue to your DevFlow workspace."
            footer={
                <>
                    Don&apos;t have an account?{" "}
                    <Link
                        to="/register" state={state}
                        className="font-medium text-primary hover:underline"
                    >
                        Create one
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
                        {error}
                    </div>
                )}

                <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-text">
                        Email
                    </label>
                    <input
                        id="login-email"
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        className="field w-full py-2.5"
                    />
                </div>

                <div>
                    <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-text">
                        Password
                    </label>
                    <input
                        id="login-password"
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        className="field w-full py-2.5"
                    />
                </div>

                <Link to="/forgot-password" className="inline-block text-sm font-medium text-primary hover:underline">Forgot password?</Link>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-action py-3 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Signing in..." : "Login"}
                </button>

                {demoAvailable && (
                    <button
                        type="button"
                        onClick={handleDemoLogin}
                        disabled={loading}
                        className="w-full rounded-xl border border-border bg-background py-2.5 text-sm font-medium text-text transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Continue as Emma (Demo)
                    </button>
                )}
            </form>
        </AuthLayout>
    );
}

export default Login;
