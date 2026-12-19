import { useState } from "react";
import DashboardPanel from "../../../components/common/DashboardPanel";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import { deleteWorkspace, setWorkspaceArchive, transferWorkspace, updateWorkspace } from "../../../api/workspaceApi";

export default function WorkspaceSettings({ workspace, isOwner, onRefresh }) {
    const [name, setName] = useState(workspace.name);
    const [description, setDescription] = useState(workspace.description ?? "");
    const [action, setAction] = useState("");
    const [target, setTarget] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const otherMembers = workspace.members?.filter((entry) => entry.user && entry.user._id !== workspace.owner?._id) ?? [];

    async function run(request, success) {
        setFeedback(null);
        setBusy(true);
        try {
            await request();
            closeDialog();
            await onRefresh();
            setFeedback({ text: success });
        } catch (err) {
            setFeedback({ error: true, text: err.response?.data?.message || "Could not update the workspace." });
        } finally {
            setBusy(false);
        }
    }

    function closeDialog() {
        setAction("");
        setConfirmation("");
        setPassword("");
        setTarget("");
    }

    return (
        <DashboardPanel title="Workspace settings">
            {feedback && !action && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "mb-3 text-sm text-danger" : "mb-3 text-sm text-success"}>{feedback.text}</p>}
            {!workspace.archivedAt && <form onSubmit={(event) => {
                event.preventDefault();
                void run(() => updateWorkspace(workspace._id, { name, description }), "Workspace settings saved.");
            }} className="grid max-w-2xl gap-3">
                <label className="grid gap-1 text-sm">Workspace name <input required maxLength={160} className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
                <label className="grid gap-1 text-sm">Workspace description <textarea className="field" maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
                <Button type="submit" disabled={busy} className="justify-self-start">Save workspace settings</Button>
            </form>}
            {isOwner && <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" disabled={busy} onClick={() => run(
                    () => setWorkspaceArchive(workspace._id, !workspace.archivedAt),
                    workspace.archivedAt ? "Workspace restored." : "Workspace archived.",
                )}>{workspace.archivedAt ? "Restore workspace" : "Archive workspace"}</Button>
                {!workspace.archivedAt && workspace.kind !== "personal" && otherMembers.length > 0 && (
                    <Button variant="secondary" disabled={busy} onClick={() => { setFeedback(null); setAction("transfer"); }}>Transfer ownership</Button>
                )}
                <Button variant="danger" disabled={busy} onClick={() => { setFeedback(null); setAction("delete"); }}>Delete workspace</Button>
            </div>}
            <Modal open={Boolean(action)} onClose={() => !busy && closeDialog()} label={action === "delete" ? "Delete workspace" : "Transfer ownership"}>
                <form className="w-[calc(100vw-2rem)] max-w-md space-y-4 p-5" onSubmit={(event) => {
                    event.preventDefault();
                    const data = { confirmation, currentPassword: password };
                    if (action === "transfer") {
                        void run(() => transferWorkspace(workspace._id, { ...data, userId: target }), "Ownership transferred.");
                    } else {
                        void run(() => deleteWorkspace(workspace._id, data), "Workspace deleted.");
                    }
                }}>
                    <h2 className="text-lg font-semibold">{action === "delete" ? "Delete workspace" : "Transfer ownership"}</h2>
                    <p className="text-sm text-muted">{action === "delete"
                        ? "Only an empty workspace can be deleted. Archive it to retain its projects and history."
                        : "The selected member becomes owner. You keep access as an admin."}</p>
                    {feedback?.error && <p role="alert" className="text-sm text-danger">{feedback.text}</p>}
                    {action === "transfer" && <label className="grid gap-1 text-sm">New owner <select required className="field" value={target} onChange={(e) => setTarget(e.target.value)}>
                        <option value="">Select a member</option>{otherMembers.map(({ user }) => <option key={user._id} value={user._id}>{user.name}</option>)}
                    </select></label>}
                    <label className="grid gap-1 text-sm">Type the workspace name <input required className="field" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></label>
                    <label className="grid gap-1 text-sm">Current password <input required type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="secondary" disabled={busy} onClick={closeDialog}>Cancel</Button>
                        <Button variant={action === "delete" ? "danger" : "primary"} type="submit" disabled={busy || confirmation !== workspace.name || !password || (action === "transfer" && !target)}>
                            {action === "delete" ? "Confirm workspace deletion" : "Confirm ownership transfer"}
                        </Button>
                    </div>
                </form>
            </Modal>
        </DashboardPanel>
    );
}
