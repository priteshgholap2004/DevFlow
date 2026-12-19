import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { cloneProjectTemplate, setProjectArchive, updateProject } from "../../../api/projectApi";
import DashboardPanel from "../../../components/common/DashboardPanel";
import Button from "../../../components/ui/Button";
import { formatDueDate } from "../../../lib/utils";

const dateInput = (value) => value?.slice(0, 10) ?? "";

export default function ProjectPlanning({ project, onRefresh }) {
    const navigate = useNavigate();
    const [mode, setMode] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [form, setForm] = useState(() => ({
        startDate: dateInput(project.startDate), dueDate: dateInput(project.dueDate),
        category: project.category ?? "", tags: (project.tags ?? []).join(", "),
        visibility: project.visibility ?? "workspace", projectMembers: (project.projectMembers ?? []).filter((id) => project.roster?.some((person) => person._id === id)),
        templateName: project.templateName ?? "",
        milestones: (project.milestones ?? []).map((item) => ({ ...item, dueDate: dateInput(item.dueDate) })),
    }));
    const [copy, setCopy] = useState({ name: "", dueDate: "" });

    function field(name, value) {
        setForm((previous) => ({ ...previous, [name]: value }));
    }

    async function perform(action) {
        setError("");
        setPending(true);
        try {
            await action();
        } catch (err) {
            setError(err.response?.data?.message || "The project could not be updated.");
        } finally {
            setPending(false);
        }
    }

    async function save(event) {
        event.preventDefault();
        await perform(async () => {
            await updateProject(project._id, {
                ...form,
                tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
            });
            setMode("");
            await onRefresh();
        });
    }

    return (
        <DashboardPanel title="Planning and access">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-muted">Start date</dt><dd>{formatDueDate(project.startDate) || "No start date"}</dd></div>
                <div><dt className="text-muted">Visibility</dt><dd>{!project.workspace ? "Personal" : project.visibility === "restricted" ? "Restricted" : "Workspace"}</dd></div>
                <div><dt className="text-muted">Category</dt><dd>{project.category || "Uncategorized"}</dd></div>
                <div><dt className="text-muted">Tags</dt><dd>{project.tags?.join(", ") || "No tags"}</dd></div>
            </dl>
            <h3 className="mt-5 text-sm font-semibold">Milestones</h3>
            {!project.milestones?.length ? <p className="mt-1 text-sm text-muted">No milestones yet.</p> : (
                <ul className="mt-2 divide-y divide-border">
                    {project.milestones.map((item, index) => <li key={index} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                        <span>{item.title}</span><span className="text-muted">{item.done ? "Completed" : "Open"} · {formatDueDate(item.dueDate)}</span>
                    </li>)}
                </ul>
            )}
            {project.templateName && <p className="mt-4 text-sm text-muted">Template: {project.templateName}</p>}
            {project.canManage && !project.workspaceArchived && <div className="mt-5 flex flex-wrap gap-2">
                {!project.archivedAt && <Button variant="secondary" onClick={() => setMode(mode === "edit" ? "" : "edit")}>Edit planning and access</Button>}
                <Button variant="secondary" disabled={pending} onClick={() => perform(async () => {
                    await setProjectArchive(project._id, !project.archivedAt);
                    await onRefresh();
                })}>{project.archivedAt ? "Restore project" : "Archive project"}</Button>
                {project.templateName && <Button variant="secondary" onClick={() => setMode(mode === "copy" ? "" : "copy")}>Create from template</Button>}
            </div>}
            {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
            {mode === "edit" && <form onSubmit={save} className="mt-5 space-y-4 border-t border-border pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm">Start date <input type="date" className="field w-full" value={form.startDate} onChange={(e) => field("startDate", e.target.value)} /></label>
                    <label className="grid gap-1 text-sm">Due date <input required type="date" className="field w-full" value={form.dueDate} onChange={(e) => field("dueDate", e.target.value)} /></label>
                    <label className="grid gap-1 text-sm">Category <input className="field w-full" maxLength={50} value={form.category} onChange={(e) => field("category", e.target.value)} /></label>
                    <label className="grid gap-1 text-sm">Tags, separated by commas <input className="field w-full" value={form.tags} onChange={(e) => field("tags", e.target.value)} /></label>
                    <label className="grid gap-1 text-sm">Template name <input className="field w-full" maxLength={100} value={form.templateName} onChange={(e) => field("templateName", e.target.value)} /></label>
                    {project.workspace && <label className="grid gap-1 text-sm">Visibility <select className="field w-full" value={form.visibility} onChange={(e) => field("visibility", e.target.value)}>
                        <option value="workspace">Everyone in the workspace</option><option value="restricted">Selected members and managers</option>
                    </select></label>}
                </div>
                {form.visibility === "restricted" && <fieldset className="space-y-1 rounded-lg border border-border p-3">
                    <legend className="px-1 text-sm font-medium">Project members</legend>
                    {project.roster?.map((member) => <label key={member._id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={form.projectMembers.includes(member._id)} onChange={(e) => field("projectMembers", e.target.checked
                            ? [...form.projectMembers, member._id]
                            : form.projectMembers.filter((id) => id !== member._id))} /> {member.name}
                    </label>)}
                </fieldset>}
                <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-semibold">Milestones</legend>
                    {form.milestones.map((item, index) => <div key={index} className="flex flex-wrap items-center gap-2">
                        <input className="field min-w-32 flex-1" aria-label={`Milestone ${index + 1} title`} required maxLength={120} value={item.title} onChange={(e) => field("milestones", form.milestones.map((row, i) => i === index ? { ...row, title: e.target.value } : row))} />
                        <input className="field" aria-label={`Milestone ${index + 1} due date`} required type="date" value={item.dueDate} onChange={(e) => field("milestones", form.milestones.map((row, i) => i === index ? { ...row, dueDate: e.target.value } : row))} />
                        <label className="flex gap-1 text-sm"><input type="checkbox" checked={item.done} onChange={(e) => field("milestones", form.milestones.map((row, i) => i === index ? { ...row, done: e.target.checked } : row))} /> Done</label>
                        <Button variant="secondary" onClick={() => field("milestones", form.milestones.filter((_, i) => i !== index))}>Remove</Button>
                    </div>)}
                    <Button variant="secondary" disabled={form.milestones.length >= 30} onClick={() => field("milestones", [...form.milestones, { title: "", dueDate: form.dueDate, done: false }])}>Add milestone</Button>
                </fieldset>
                <Button disabled={pending} type="submit">Save project planning</Button>
            </form>}
            {mode === "copy" && <form className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2" onSubmit={(event) => {
                event.preventDefault();
                void perform(async () => {
                    const { data } = await cloneProjectTemplate(project._id, copy);
                    navigate(`/dashboard/projects/${data.data._id}`);
                });
            }}>
                <label className="grid gap-1 text-sm">New project name <input className="field" required value={copy.name} onChange={(e) => setCopy({ ...copy, name: e.target.value })} /></label>
                <label className="grid gap-1 text-sm">New due date <input type="date" className="field" required value={copy.dueDate} onChange={(e) => setCopy({ ...copy, dueDate: e.target.value })} /></label>
                <Button type="submit" disabled={pending}>Create project copy</Button>
            </form>}
        </DashboardPanel>
    );
}
