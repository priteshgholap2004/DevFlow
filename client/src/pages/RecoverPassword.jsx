import { useState } from "react";
import { Link } from "react-router-dom";
import { requestPasswordReset, resetPassword } from "../api/authApi";
import AuthCodeInput from "../components/ui/AuthCodeInput";
import Button from "../components/ui/Button";
import AuthLayout from "../layouts/AuthLayout";

export default function RecoverPassword() {
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [step, setStep] = useState("email");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    async function submit(event) {
        event?.preventDefault();
        setError("");
        setPending(true);
        try {
            if (step === "email" || !event) {
                const response = await requestPasswordReset({ email });
                setNotice(response.data.message);
                setStep("code");
            } else {
                const response = await resetPassword({ email, code, newPassword: password });
                setNotice(response.data.message);
                setPassword("");
                setCode("");
                setStep("done");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Request failed. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <AuthLayout title="Reset password" footer={<Link to="/login" className="font-medium text-primary hover:underline">Back to sign in</Link>}>
            {notice && <p role="status" className="mb-4 text-sm text-muted">{notice}</p>}
            {step !== "done" && (
                <form onSubmit={submit} className="space-y-4">
                    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                    <div>
                        <label htmlFor="recovery-email" className="mb-1.5 block text-sm font-medium">Email</label>
                        <input id="recovery-email" type="email" autoComplete="email" className="field w-full"
                            required value={email} onChange={(event) => setEmail(event.target.value)} />
                    </div>
                    {step === "code" && <>
                        <AuthCodeInput id="recovery-code" value={code} onChange={setCode} />
                        <div>
                            <label htmlFor="recovery-password" className="mb-1.5 block text-sm font-medium">New password</label>
                            <input id="recovery-password" className="field w-full" type="password" autoComplete="new-password"
                                required minLength={6} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} />
                        </div>
                    </>}
                    <Button type="submit" disabled={pending} className="w-full">{step === "email" ? "Send reset code" : "Reset password"}</Button>
                    {step === "email"
                        ? <Button variant="secondary" onClick={() => setStep("code")}>I have a reset code</Button>
                        : <Button variant="secondary" disabled={pending || !email} onClick={() => submit()}>Resend code</Button>}
                </form>
            )}
        </AuthLayout>
    );
}
