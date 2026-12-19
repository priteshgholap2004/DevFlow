import { useState } from "react";
import { deleteAccount } from "../../api/authApi";
import { useAuth } from "../../hooks/useAuth";
import DashboardPanel from "./DashboardPanel";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

export default function DeleteAccountPanel() {
    const { logout } = useAuth();
    const [open, setOpen] = useState(false);
    const [confirmation, setConfirmation] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    function close() {
        if (pending) return;
        setOpen(false);
        setPassword("");
        setConfirmation("");
        setError("");
    }

    async function submit(event) {
        event.preventDefault();
        setError("");
        setPending(true);
        try {
            await deleteAccount({ confirmation, currentPassword: password });
            logout();
        } catch (err) {
            setError(err.response?.data?.message || "Account deletion failed. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <DashboardPanel title="Delete account" description="Shared work and its history are retained. Remove your personal projects and resolve any shared workspace ownership before deleting your account.">
            <Button variant="danger" onClick={() => setOpen(true)}>Delete account</Button>
            <Modal open={open} onClose={close} label="Delete your DevFlow account">
                <form onSubmit={submit} className="w-[calc(100vw-2rem)] max-w-md space-y-4 p-5 sm:p-6">
                    <h2 className="text-lg font-semibold">Delete your DevFlow account</h2>
                    <p className="text-sm text-muted">This signs you out everywhere and removes your profile. You cannot undo it.</p>
                    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                    <div>
                        <label htmlFor="delete-current-password" className="mb-1.5 block text-sm font-medium">Current password</label>
                        <input id="delete-current-password" type="password" autoComplete="current-password" required className="field w-full"
                            value={password} onChange={(event) => setPassword(event.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="delete-confirmation" className="mb-1.5 block text-sm font-medium">Type DELETE to confirm</label>
                        <input id="delete-confirmation" required className="field w-full"
                            value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="secondary" disabled={pending} onClick={close}>Cancel</Button>
                        <Button type="submit" variant="danger" disabled={pending || confirmation !== "DELETE" || !password}>Delete permanently</Button>
                    </div>
                </form>
            </Modal>
        </DashboardPanel>
    );
}
