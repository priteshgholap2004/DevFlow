import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthCodeInput from "../components/ui/AuthCodeInput";
import Button from "../components/ui/Button";
import { registerUser, resendRegistration, verifyRegistration } from "../api/authApi";
import { useAuth } from "../hooks/useAuth";
import AuthLayout from "../layouts/AuthLayout";

function Register() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const destination = () => state?.returnTo === "/invitations" || sessionStorage.getItem("workspaceInvitation") ? "/invitations" : "/dashboard";
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [verification, setVerification] = useState(false);
    const [code, setCode] = useState("");
    const [notice, setNotice] = useState("");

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

            setVerification(true);
            setNotice(response.data.message);
            setFormData((previous) => ({ ...previous, email: trimmedEmail, password: "", confirmPassword: "" }));
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    async function handleVerification(event) {
        event?.preventDefault();
        setLoading(true);
        setError("");
        try {
            const data = { email: formData.email.trim() };
            if (!event) {
                const response = await resendRegistration(data);
                setNotice(response.data.message);
            } else {
                const response = await verifyRegistration({ ...data, code });
                login(response.data.data, response.data.token);
                navigate(destination());
            }
        } catch (err) {
            setError(err.response?.data?.message || "Verification failed. Try again.");
        } finally {
            setLoading(false);
        }
    }

    if (verification) {
        return (
            <AuthLayout title="Verify your email" footer={<Link to="/login" state={state} className="text-primary hover:underline">Back to sign in</Link>}>
                <form className="space-y-4" onSubmit={handleVerification}>
                    {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
                    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                    <div>
                        <label htmlFor="verification-email" className="mb-1.5 block text-sm font-medium">Email</label>
                        <input id="verification-email" name="email" type="email" autoComplete="email" required
                            value={formData.email} onChange={handleChange} className="field w-full" />
                    </div>
                    <AuthCodeInput id="registration-code" value={code} onChange={setCode} />
                    <Button type="submit" className="w-full" disabled={loading}>Verify and sign in</Button>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" disabled={loading || !formData.email} onClick={() => handleVerification()}>Resend code</Button>
                        <Button variant="secondary" disabled={loading} onClick={() => { setVerification(false); setError(""); }}>Start registration</Button>
                    </div>
                </form>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Create Account"
            subtitle="Verify your email to finish creating an account."
            footer={
                <>
                    Already have an account?{" "}
                    <Link
                        to="/login" state={state}
                        className="font-medium text-primary hover:underline"
                    >
                        Sign in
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
                    <label htmlFor="register-full-name" className="mb-1.5 block text-sm font-medium text-text">
                        Full Name
                    </label>
                    <input
                        id="register-full-name"
                        type="text"
                        name="name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={handleChange}
                        autoComplete="name"
                        className="field w-full py-2.5"
                    />
                </div>

                <div>
                    <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium text-text">
                        Email
                    </label>
                    <input
                        id="register-email"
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
                    <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium text-text">
                        Password
                    </label>
                    <input
                        id="register-password"
                        type="password"
                        name="password"
                        placeholder="Minimum 6 characters"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        className="field w-full py-2.5"
                    />
                </div>

                <div>
                    <label htmlFor="register-confirm-password" className="mb-1.5 block text-sm font-medium text-text">
                        Confirm Password
                    </label>
                    <input
                        id="register-confirm-password"
                        type="password"
                        name="confirmPassword"
                        placeholder="Re-enter your password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        className="field w-full py-2.5"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-action py-3 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Creating account..." : "Create Account"}
                </button>
                <Button variant="secondary" className="w-full" onClick={() => { setVerification(true); setError(""); }}>I have a verification code</Button>
            </form>
        </AuthLayout>
    );
}

export default Register;
