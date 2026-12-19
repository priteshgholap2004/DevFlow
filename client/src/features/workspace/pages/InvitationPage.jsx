import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getIncomingInvitations, respondToInvitation, respondToInvitationLink } from "../../../api/workspaceApi";
import AuthLayout from "../../../layouts/AuthLayout";
import Button from "../../../components/ui/Button";
import { useAuth } from "../../../hooks/useAuth";
import { useWorkspace } from "../../../hooks/useWorkspace";
import { formatDate } from "../../../lib/utils";

export default function InvitationPage() {
    const { user, loading } = useAuth();
    const { refreshWorkspaces, selectWorkspace } = useWorkspace();
    const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token")
        || sessionStorage.getItem("workspaceInvitation") || "");
    const [inbox, setInbox] = useState(null);
    const userId = user?._id;
    const rows = inbox?.userId === userId && inbox ? inbox.rows : [];
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        if (token) sessionStorage.setItem("workspaceInvitation", token);
        if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }, [token]);

    const verified = Boolean(user?.emailVerified);
    useEffect(() => {
        let active = true;
        if (verified) {
            getIncomingInvitations().then(({ data }) => { if (active) setInbox({ userId, rows: data.data }); })
                .catch(() => { if (active) setError("Could not load invitations."); });
        }
        return () => { active = false; };
    }, [userId, verified]);

    function dismissLink() {
        sessionStorage.removeItem("workspaceInvitation");
        setToken("");
    }

    async function respond(response, row) {
        setPending(true);
        setError("");
        setNotice("");
        try {
            const { data } = row
                ? await respondToInvitation(row._id, response)
                : await respondToInvitationLink(token, response);
            if (token) dismissLink();
            setInbox((previous) => previous?.userId === userId && previous
                ? { ...previous, rows: previous.rows.filter((invite) => invite.workspace !== data.data.workspace) }
                : previous);
            if (response === "accepted") {
                try {
                    await refreshWorkspaces();
                    selectWorkspace(data.data.workspace);
                } catch {
                    // Membership is already saved and will load on the next visit.
                }
                setNotice("Invitation accepted. Your workspace is ready.");
            } else {
                setNotice("Invitation declined.");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Could not respond to the invitation.");
        } finally {
            setPending(false);
        }
    }

    return (
        <AuthLayout title="Workspace invitations" footer={<Link className="font-medium text-primary hover:underline" to={user ? "/dashboard/team" : "/"}>{user ? "Open Team & Workspaces" : "Back to DevFlow"}</Link>}>
            {loading ? <p className="text-sm text-muted">Checking your session…</p> : !user ? (
                <div className="space-y-3">
                    <p className="text-sm text-muted">Sign in or register with the email that received the invitation.</p>
                    <div className="flex flex-wrap gap-3 text-sm font-medium text-primary">
                        <Link to="/login" state={{ returnTo: "/invitations" }}>Sign in</Link>
                        <Link to="/register" state={{ returnTo: "/invitations" }}>Create an account</Link>
                    </div>
                </div>
            ) : !verified ? <p className="text-sm text-muted">
                Verify your email in <Link className="text-primary hover:underline" to="/dashboard/settings">Settings</Link> before responding.
            </p> : (
                <div className="space-y-4">
                    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                    {notice && <p role="status" className="text-sm text-success">{notice}</p>}
                    {token && <section className="space-y-2 rounded-lg border border-border p-3">
                        <h2 className="text-sm font-semibold">Respond to the invitation link</h2>
                        <div className="flex flex-wrap gap-2">
                            <Button disabled={pending} onClick={() => respond("accepted")}>Accept link invitation</Button>
                            <Button disabled={pending} variant="secondary" onClick={() => respond("rejected")}>Decline link invitation</Button>
                            <Button disabled={pending} variant="secondary" onClick={dismissLink}>Dismiss link</Button>
                        </div>
                    </section>}
                    {rows.length ? rows.map((row) => <section key={row._id} className="space-y-2 rounded-lg border border-border p-3">
                        <h2 className="text-sm font-semibold">{row.workspaceName}</h2>
                        <p className="text-sm text-muted">{row.role} · Expires {formatDate(row.expiresAt)}</p>
                        <div className="flex flex-wrap gap-2">
                            <Button disabled={pending} onClick={() => respond("accepted", row)}>Accept invitation</Button>
                            <Button disabled={pending} variant="secondary" onClick={() => respond("rejected", row)}>Decline</Button>
                        </div>
                    </section>) : !token && <p className="text-sm text-muted">No pending invitations.</p>}
                </div>
            )}
        </AuthLayout>
    );
}
