import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../api/authApi";
import { useAuth } from "../hooks/useAuth";
import AuthLayout from "../layouts/AuthLayout";

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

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
            navigate("/dashboard");
        } catch (err) {
            if (!err.response) {
                setError(
                    "Cannot reach API server at localhost:5000. Make sure the backend server is running."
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
                        to="/register"
                        className="font-medium text-primary hover:underline"
                    >
                        Create one
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
                        {error}
                    </div>
                )}

                <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">
                        Email
                    </label>
                    <input
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition-all focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20"
                    />
                </div>

                <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">
                        Password
                    </label>
                    <input
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition-all focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-primary py-3 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Signing in..." : "Login"}
                </button>

                <button
                    type="button"
                    onClick={handleDemoLogin}
                    disabled={loading}
                    className="w-full rounded-xl border border-border bg-background py-2.5 text-sm font-medium text-text transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                    Continue as Emma (Demo)
                </button>
            </form>
        </AuthLayout>
    );
}

export default Login;
