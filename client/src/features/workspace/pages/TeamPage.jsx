import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import PageHeader from "../../../components/common/PageHeader";
import DashboardPanel from "../../../components/common/DashboardPanel";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import { createWorkspace, getWorkspaceWorkload, removeMember, updateMemberRole } from "../../../api/workspaceApi";
import { useAuth } from "../../../hooks/useAuth";
import { useWorkspace } from "../../../hooks/useWorkspace";
import WorkspaceInvitations from "./WorkspaceInvitations";
import WorkspaceSettings from "./WorkspaceSettings";

const emptyForm = { name: "", description: "", kind: "team" };
const roleClasses = { Owner: "bg-primary/10 text-primary", Admin: "bg-warning/10 text-warning", Member: "bg-elevated text-muted" };

export default function TeamPage() {
    const { user } = useAuth();
    const { workspaces, activeWorkspace, loading, selectWorkspace, refreshWorkspaces } = useWorkspace();
    const id = activeWorkspace?._id;
    const [creating, setCreating] = useState(false);
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [feedback, setFeedback] = useState(null);
    const [workload, setWorkload] = useState(null);
    const role = activeWorkspace?.owner?._id === user?._id ? "Owner"
        : activeWorkspace?.members?.find((entry) => entry.user?._id === user?._id)?.role;
    const isOwner = role === "Owner";
    const canManage = isOwner || role === "Admin";
    const lastChange = activeWorkspace?.updatedAt;
    const currentWorkload = workload && workload.id === id ? workload : null;
    const counters = currentWorkload?.data;

    useEffect(() => {
        let active = true;
        if (id) getWorkspaceWorkload(id).then(({ data }) => { if (active) setWorkload({ id, data: data.data }); })
            .catch(() => { if (active) setWorkload({ id, error: true }); });
        return () => { active = false; };
    }, [id, lastChange]);

    async function perform(request, success) {
        setBusy(true);
        setFeedback(null);
        try {
            const result = await request();
            await refreshWorkspaces();
            if (result) selectWorkspace(result);
            setFeedback({ text: success });
        } catch (err) {
            setFeedback({ error: true, text: err.response?.data?.message || "Could not update the workspace." });
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="app-page">
            <PageHeader title="Team &amp; Workspaces" description="Manage workspaces, members, invitations, and workload.">
                <Link to="/invitations" className="inline-flex rounded-lg border border-outline px-3 py-2 text-sm font-semibold hover:bg-elevated">My invitations</Link>
                <Button onClick={() => { setFeedback(null); setCreating(true); }}><Plus size={18} /> New Workspace</Button>
            </PageHeader>
            {feedback && !creating && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-danger" : "text-sm text-success"}>{feedback.text}</p>}

            <section aria-label="Workspaces" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {workspaces.map((workspace) => <button key={workspace._id} type="button" aria-pressed={workspace._id === id}
                    onClick={() => { setFeedback(null); selectWorkspace(workspace._id); }}
                    className={`rounded-xl border bg-card p-4 text-left ${workspace._id === id ? "border-primary" : "border-border hover:border-primary"}`}>
                    <span className="block font-semibold">{workspace.name}</span>
                    <span className="mt-1 block text-sm text-muted">{workspace.kind === "personal" ? "Personal" : "Team"}{workspace.archivedAt ? " · Archived" : ""}</span>
                    {workspace.description && <span className="mt-2 block text-sm text-muted">{workspace.description}</span>}
                </button>)}
            </section>

            {activeWorkspace && canManage && <WorkspaceSettings key={`${id}:${lastChange}`} workspace={activeWorkspace} isOwner={isOwner} onRefresh={refreshWorkspaces} />}

            {activeWorkspace && canManage && activeWorkspace.kind !== "personal" && <WorkspaceInvitations key={id} workspace={activeWorkspace} />}

            <DashboardPanel title="Workspace members" description={activeWorkspace ? `Visible workload for ${activeWorkspace.name}` : undefined}>
                {loading ? <p className="text-sm text-muted">Loading workspace members…</p> : !activeWorkspace ? <p className="text-sm text-muted">Select a workspace.</p> : (
                    <>
                        {currentWorkload?.error && <p role="alert" className="mb-2 text-sm text-danger">Could not load workload.</p>}
                        {counters && <p className="mb-3 text-sm text-muted">{counters.unassigned} open tasks unassigned.</p>}
                        <ul className="divide-y divide-border">
                            {activeWorkspace.members?.map(({ user: person, role: memberRole }) => {
                                if (!person) return null;
                                const own = person._id === activeWorkspace.owner?._id;
                                const role = own ? "Owner" : memberRole === "Owner" ? "Admin" : memberRole;
                                const assigned = counters?.members.find((entry) => entry.userId === person._id);
                                return <li key={person._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <Avatar name={person.name} image={person.avatar} />
                                        <div><p className="text-sm font-medium">{person.name}{person._id === user?._id ? " (you)" : ""}</p>
                                            <p className="text-xs text-muted">{person.email}</p></div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {assigned && <span className="text-xs text-muted">{assigned.open} open · {assigned.done} done</span>}
                                        {isOwner && !own && !activeWorkspace.archivedAt ? <select className="field" aria-label={`Role for ${person.name}`} value={role} disabled={busy}
                                            onChange={(event) => perform(() => updateMemberRole(id, person._id, event.target.value).then(() => null), "Role updated.")}>
                                            <option>Admin</option><option>Member</option>
                                        </select> : <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${roleClasses[role]}`}>{role}</span>}
                                        {!own && !activeWorkspace.archivedAt && (canManage || person._id === user?._id) && <button type="button" className="icon-button text-danger"
                                            aria-label={`Remove ${person.name}`} disabled={busy} onClick={() => {
                                                if (window.confirm(person._id === user?._id ? "Leave this workspace?" : `Remove ${person.name} from this workspace?`)) {
                                                    void perform(() => removeMember(id, person._id).then(() => null), "Membership removed.");
                                                }
                                            }}><Trash2 size={16} /></button>}
                                    </div>
                                </li>;
                            })}
                        </ul>
                    </>
                )}
            </DashboardPanel>

            <Modal label="New workspace" open={creating} onClose={() => !busy && setCreating(false)}>
                <form className="w-[calc(100vw-2rem)] max-w-md space-y-4 p-5" onSubmit={(event) => {
                    event.preventDefault();
                    void perform(async () => {
                        const response = await createWorkspace(form);
                        setCreating(false);
                        setForm(emptyForm);
                        return response.data.data._id;
                    }, "Workspace created.");
                }}>
                    <h2 className="text-lg font-semibold">Create Workspace</h2>
                    {feedback?.error && <p role="alert" className="text-sm text-danger">{feedback.text}</p>}
                    <label className="grid gap-1 text-sm">Workspace name <input className="field" required maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                    <label className="grid gap-1 text-sm">Description <textarea className="field" maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
                    <label className="grid gap-1 text-sm">Workspace type <select className="field" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                        <option value="team">Team</option><option value="personal">Personal</option>
                    </select></label>
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" disabled={busy} onClick={() => setCreating(false)}>Cancel</Button>
                        <Button type="submit" disabled={busy}>Create</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
