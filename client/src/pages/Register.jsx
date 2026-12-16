import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../api/authApi";
import { useAuth } from "../hooks/useAuth";
import AuthLayout from "../layouts/AuthLayout";

function Register() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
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

    const handleSubmit = async (e) => {
        e.preventDefault();

        const trimmedName = formData.name.trim();
        const trimmedEmail = formData.email.trim();

        if (!trimmedName || !trimmedEmail || !formData.password) {
            setError("All fields are required.");
            return;
        }

        if (formData.password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await registerUser({
                name: trimmedName,
                email: trimmedEmail,
                password: formData.password,
            });

            login(response.data.data, response.data.token);
            navigate("/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create Account"
            subtitle="Set up your DevFlow account in seconds."
            footer={
                <>
                    Already have an account?{" "}
                    <Link
                        to="/login"
                        className="font-medium text-primary hover:underline"
                    >
                        Sign in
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
                        Full Name
                    </label>
                    <input
                        type="text"
                        name="name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={handleChange}
                        autoComplete="name"
                        className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition-all focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20"
                    />
                </div>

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
                        placeholder="Minimum 6 characters"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition-all focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20"
                    />
                </div>

                <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted">
                        Confirm Password
                    </label>
                    <input
                        type="password"
                        name="confirmPassword"
                        placeholder="Re-enter your password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition-all focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-primary py-3 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Creating account..." : "Create Account"}
                </button>
            </form>
        </AuthLayout>
    );
}

export default Register;
