import { useState } from "react";
import { Plus, Shield, Trash2, UserPlus } from "lucide-react";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import DashboardPanel from "../../../components/common/DashboardPanel";
import {
    createWorkspace,
    inviteMember,
    removeMember,
    updateMemberRole,
} from "../../../api/workspaceApi";
import { useAuth } from "../../../hooks/useAuth";
import { useWorkspace } from "../../../hooks/useWorkspace";

const roleBadgeStyles = {
    Owner: "bg-primary/12 text-primary",
    Admin: "bg-warning/15 text-warning",
    Member: "bg-hover text-muted",
};

function TeamPage() {
    const { user } = useAuth();
    const {
        workspaces,
        activeWorkspace,
        loading,
        selectWorkspace,
        refreshWorkspaces,
    } = useWorkspace();

    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteRole, setInviteRole] = useState("Member");
    const [inviting, setInviting] = useState(false);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newWsName, setNewWsName] = useState("");
    const [newWsDesc, setNewWsDesc] = useState("");
    const [creating, setCreating] = useState(false);

    const [feedback, setFeedback] = useState({ type: "", text: "" });

    const currentMember = activeWorkspace?.members?.find(
        (m) => (m.user?._id || m.user) === user?._id
    );
    const currentRole = currentMember?.role || "Member";
    const canManageMembers =
        currentRole === "Owner" || currentRole === "Admin";
    const isOwner = currentRole === "Owner";

    const handleInvite = async (e) => {
        e.preventDefault();
        if (!activeWorkspace || !inviteEmail.trim()) return;

        try {
            setInviting(true);
            setFeedback({ type: "", text: "" });
            const response = await inviteMember(activeWorkspace._id, {
                email: inviteEmail.trim(),
                role: inviteRole,
            });
            setInviteEmail("");
            await refreshWorkspaces();
            setFeedback({
                type: "success",
                text: response.data.message || "Member added.",
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err.response?.data?.message || "Failed to invite member.",
            });
        } finally {
            setInviting(false);
        }
    };

    const handleRoleChange = async (memberUserId, nextRole) => {
        if (!activeWorkspace) return;
        try {
            setFeedback({ type: "", text: "" });
            await updateMemberRole(activeWorkspace._id, memberUserId, nextRole);
            await refreshWorkspaces();
            setFeedback({ type: "success", text: "Member role updated." });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err.response?.data?.message || "Failed to update role.",
            });
        }
    };

    const handleRemoveMember = async (memberUserId) => {
        if (!activeWorkspace) return;
        try {
            setFeedback({ type: "", text: "" });
            await removeMember(activeWorkspace._id, memberUserId);
            await refreshWorkspaces();
            setFeedback({ type: "success", text: "Member removed." });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err.response?.data?.message || "Failed to remove member.",
            });
        }
    };

    const handleCreateWorkspace = async (e) => {
        e.preventDefault();
        if (!newWsName.trim() || creating) return;

        try {
            setCreating(true);
            const response = await createWorkspace({
                name: newWsName.trim(),
                description: newWsDesc.trim(),
            });
            await refreshWorkspaces();
            selectWorkspace(response.data.data._id);
            setNewWsName("");
            setNewWsDesc("");
            setIsCreateOpen(false);
            setFeedback({
                type: "success",
                text: `Workspace "${response.data.data.name}" created.`,
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err.response?.data?.message ||
                    "Failed to create workspace.",
            });
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-text">
                        Team & Workspaces
                    </h1>
                    <p className="mt-2 text-muted">
                        Manage workspaces, invite collaborators, and assign roles.
                    </p>
                </div>

                <Button onClick={() => setIsCreateOpen(true)}>
                    <Plus size={18} />
                    New Workspace
                </Button>
            </div>

            {feedback.text && (
                <div
                    className={`rounded-xl border px-4 py-3 text-sm ${
                        feedback.type === "error"
                            ? "border-danger/30 bg-danger/10 text-danger"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    }`}
                >
                    {feedback.text}
                </div>
            )}

            {/* Workspace Switcher Cards */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {workspaces.map((ws) => {
                    const isSelected = ws._id === activeWorkspace?._id;
                    return (
                        <button
                            key={ws._id}
                            type="button"
                            onClick={() => selectWorkspace(ws._id)}
                            className={`rounded-2xl border p-5 text-left transition ${
                                isSelected
                                    ? "border-primary bg-card shadow-glow"
                                    : "border-border bg-card/60 hover:border-primary/40"
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="truncate font-semibold text-text">
                                    {ws.name}
                                </h2>
                                {isSelected && (
                                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary">
                                        Active
                                    </span>
                                )}
                            </div>
                            <p className="mt-1.5 line-clamp-2 text-xs text-muted">
                                {ws.description || "Collaborative workspace"}
                            </p>
                            <p className="mt-3 text-xs font-medium text-muted">
                                {ws.members?.length || 0} member
                                {(ws.members?.length || 0) === 1 ? "" : "s"}
                            </p>
                        </button>
                    );
                })}
            </section>

            {/* Invite Member */}
            {activeWorkspace && canManageMembers && (
                <DashboardPanel
                    title={`Invite Member to ${activeWorkspace.name}`}
                    description="Add an existing DevFlow user by their registered email address."
                >
                    <form
                        onSubmit={handleInvite}
                        className="flex flex-col gap-3 sm:flex-row"
                    >
                        <input
                            type="email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            placeholder="teammate@example.com"
                            className="flex-1 rounded-full border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />
                        <select
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value)}
                            className="rounded-full border border-border bg-elevated/80 px-4 py-2.5 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                        >
                            <option value="Member">Member</option>
                            <option value="Admin">Admin</option>
                        </select>
                        <Button type="submit" disabled={inviting || !inviteEmail.trim()}>
                            <UserPlus size={17} />
                            {inviting ? "Adding..." : "Add Member"}
                        </Button>
                    </form>
                </DashboardPanel>
            )}

            {/* Members List */}
            <DashboardPanel
                title="Workspace Members"
                description={
                    activeWorkspace
                        ? `People with access to ${activeWorkspace.name}.`
                        : "Select a workspace to view members."
                }
            >
                {loading ? (
                    <p className="py-6 text-sm text-muted">
                        Loading workspace members...
                    </p>
                ) : !activeWorkspace || activeWorkspace.members?.length === 0 ? (
                    <p className="py-6 text-sm text-muted">
                        No members in this workspace yet.
                    </p>
                ) : (
                    <div className="divide-y divide-border">
                        {activeWorkspace.members.map((member) => {
                            const memberUser = member.user;
                            if (!memberUser) return null;
                            const isSelf = memberUser._id === user?._id;
                            const isWorkspaceOwner = member.role === "Owner";

                            return (
                                <div
                                    key={memberUser._id}
                                    className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex items-center gap-3">
                                        <Avatar
                                            name={memberUser.name}
                                            image={memberUser.avatar}
                                        />
                                        <div>
                                            <p className="font-medium text-text">
                                                {memberUser.name}{" "}
                                                {isSelf && (
                                                    <span className="text-xs text-muted">
                                                        (You)
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-muted">
                                                {memberUser.email}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        {isOwner && !isWorkspaceOwner ? (
                                            <select
                                                value={member.role}
                                                onChange={(e) =>
                                                    handleRoleChange(
                                                        memberUser._id,
                                                        e.target.value
                                                    )
                                                }
                                                className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-text outline-none focus:border-primary"
                                            >
                                                <option value="Member">
                                                    Member
                                                </option>
                                                <option value="Admin">
                                                    Admin
                                                </option>
                                            </select>
                                        ) : (
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                                                    roleBadgeStyles[member.role]
                                                }`}
                                            >
                                                <Shield size={12} />
                                                {member.role}
                                            </span>
                                        )}

                                        {!isWorkspaceOwner &&
                                            (canManageMembers || isSelf) && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRemoveMember(
                                                            memberUser._id
                                                        )
                                                    }
                                                    className="rounded-lg p-2 text-muted transition hover:bg-danger/10 hover:text-danger"
                                                    aria-label={`Remove ${memberUser.name}`}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </DashboardPanel>

            <Modal
                open={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
            >
                <form
                    onSubmit={handleCreateWorkspace}
                    className="w-[92vw] max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-5"
                >
                    <h2 className="text-xl font-semibold tracking-tight text-text">
                        Create Workspace
                    </h2>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted">
                            Workspace Name
                        </label>
                        <input
                            type="text"
                            value={newWsName}
                            onChange={(e) => setNewWsName(e.target.value)}
                            placeholder="e.g. Engineering Core"
                            className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted">
                            Description
                        </label>
                        <textarea
                            rows="3"
                            value={newWsDesc}
                            onChange={(e) => setNewWsDesc(e.target.value)}
                            placeholder="What is this workspace for?"
                            className="w-full resize-none rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            onClick={() => setIsCreateOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={!newWsName.trim() || creating}
                        >
                            {creating ? "Creating..." : "Create"}
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}

export default TeamPage;
