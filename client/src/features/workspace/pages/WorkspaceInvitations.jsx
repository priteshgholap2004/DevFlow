import { useEffect, useState } from "react";
import { getWorkspaceInvitations, inviteMember, revokeInvitation } from "../../../api/workspaceApi";
import DashboardPanel from "../../../components/common/DashboardPanel";
import Button from "../../../components/ui/Button";
import { formatDate } from "../../../lib/utils";

export default function WorkspaceInvitations({ workspace }) {
    const id = workspace._id;
    const [rows, setRows] = useState([]);
    const [pending, setPending] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("Member");

    useEffect(() => {
        let active = true;
        getWorkspaceInvitations(id).then(({ data }) => { if (active) setRows(data.data); })
            .catch(() => { if (active) setFeedback({ error: true, text: "Could not load workspace invitations." }); });
        return () => { active = false; };
    }, [id]);

    async function change(action) {
        setPending(true);
        setFeedback(null);
        try {
            const text = await action();
            setFeedback({ text });
            const { data } = await getWorkspaceInvitations(id);
            setRows(data.data);
        } catch (err) {
            setFeedback({ error: true, text: err.response?.data?.message || "Could not update the invitation." });
        } finally {
            setPending(false);
        }
    }

    return (
        <DashboardPanel title="Workspace invitations" description="Invited people must accept from an account with the verified email address.">
            {!workspace.archivedAt && <form className="mb-4 flex flex-wrap items-end gap-3" onSubmit={(event) => {
                event.preventDefault();
                void change(async () => {
                    const { data } = await inviteMember(id, { email, role });
                    setEmail("");
                    if (data.data.delivery === "email") return "Invitation emailed.";
                    if (data.data.delivery === "email-failed") return "Invitation created. Email delivery failed.";
                    return "Invitation created in DevFlow. Email delivery is off.";
                });
            }}>
                <label className="grid min-w-0 flex-1 gap-1 text-sm">Invitee email <input type="email" className="field w-full" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <label className="grid gap-1 text-sm">Role <select className="field" value={role} onChange={(e) => setRole(e.target.value)}><option>Member</option><option>Admin</option></select></label>
                <Button disabled={pending || !email.trim()} type="submit">Send invitation</Button>
            </form>}
            {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "my-2 text-sm text-danger" : "my-2 text-sm text-success"}>{feedback.text}</p>}
            {!rows.length && <p className="text-sm text-muted">No invitations yet.</p>}
            <ul className="divide-y divide-border">
                {rows.map((row) => <li key={row._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0"><p>{row.email}</p><p className="text-muted">{row.role} · <span className="capitalize">{row.state}</span> · {formatDate(row.expiresAt)}</p></div>
                    {row.state === "pending" && <Button variant="secondary" disabled={pending}
                        onClick={() => change(async () => { await revokeInvitation(id, row._id); return "Invitation revoked."; })}>Revoke invitation</Button>}
                </li>)}
            </ul>
        </DashboardPanel>
    );
}
