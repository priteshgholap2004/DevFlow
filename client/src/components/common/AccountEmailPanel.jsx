import { useState } from "react";
import { requestEmailChange, verifyEmailChange } from "../../api/authApi";
import { useAuth } from "../../hooks/useAuth";
import AuthCodeInput from "../ui/AuthCodeInput";
import Button from "../ui/Button";
import DashboardPanel from "./DashboardPanel";

export default function AccountEmailPanel() {
    const { user, login } = useAuth();
    const [email, setEmail] = useState(() => user?.emailVerified ? "" : user?.email ?? "");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");
    const [step, setStep] = useState("address");
    const [pending, setPending] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    async function submit(event) {
        event.preventDefault();
        setPending(true);
        setError("");
        try {
            if (step === "address") {
                const { data } = await requestEmailChange({ email, currentPassword: password });
                setPassword("");
                setNotice(data.message);
                setStep("verify");
            } else {
                const { data } = await verifyEmailChange({ code });
                login(data.data, data.token);
                setEmail("");
                setCode("");
                setStep("address");
                setNotice("Email updated. Other sessions have been signed out.");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Email change failed. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <DashboardPanel title="Email address" description={user?.email}>
            <form onSubmit={submit} className="max-w-xl space-y-4">
                {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                {step === "address" ? <>
                    <div>
                        <label htmlFor="new-account-email" className="mb-1.5 block text-sm font-medium">{user?.emailVerified ? "New email address" : "Email address to verify"}</label>
                        <input id="new-account-email" type="email" className="field w-full" autoComplete="email" required
                            value={email} onChange={(event) => setEmail(event.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="email-current-password" className="mb-1.5 block text-sm font-medium">Current password</label>
                        <input id="email-current-password" type="password" className="field w-full" autoComplete="current-password" required
                            value={password} onChange={(event) => setPassword(event.target.value)} />
                    </div>
                </> : <AuthCodeInput id="email-change-code" value={code} onChange={setCode} />}
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={pending}>{step === "address" ? "Send verification code" : "Verify new email"}</Button>
                    {step === "verify" && <Button variant="secondary" disabled={pending} onClick={() => {
                        setStep("address");
                        setCode("");
                        setNotice("");
                        setError("");
                    }}>Change address or resend</Button>}
                </div>
            </form>
        </DashboardPanel>
    );
}
