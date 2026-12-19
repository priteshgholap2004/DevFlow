import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageHeader from "../../../components/common/PageHeader";
import DashboardPanel from "../../../components/common/DashboardPanel";
import Button from "../../../components/ui/Button";
import { getProjectById } from "../../../api/projectApi";
import { addTaskComment, createTask, deleteTaskAttachment, deleteTaskComment, downloadTaskAttachment,
    getTask, saveChecklist, updateTask, uploadTaskAttachment } from "../../../api/taskApi";
import { useAuth } from "../../../hooks/useAuth";
import { formatDate, formatDueDate } from "../../../lib/utils";
import { TASK_STATUSES } from "../constants/taskOptions";
import TimeTracking from "../../calendar/TimeTracking";
import TaskGitHub from "../../github/TaskGitHub";

function fileData(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = () => reject(new Error("Couldn't read the file."));
        reader.readAsDataURL(file);
    });
}

export default function TaskDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const [record, setRecord] = useState(null);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        let ignore = false;
        async function load() {
            try {
                const { data: { data: task } } = await getTask(id);
                const { data: { data: project } } = await getProjectById(task.project);
                if (!ignore) {
                    setRecord({ task, project });
                    setLoadError("");
                }
            } catch (err) {
                if (!ignore) setLoadError(err.response?.data?.message || "Could not load task.");
            }
        }
        void load();
        return () => { ignore = true; };
    }, [id]);

    if (loadError) return <div className="app-page"><p role="alert" className="text-danger">{loadError}</p><Link to="/dashboard/tasks" className="text-primary">Back to tasks</Link></div>;
    if (record?.task._id !== id?.toLowerCase()) return <p className="text-sm text-muted">Loading task…</p>;
    return <TaskContent key={id} {...record} userId={user?._id} />;
}

function TaskContent({ task: initial, project, userId }) {
    const [task, setTask] = useState(initial);
    const [list, setList] = useState(initial.checklist ?? []);
    const [links, setLinks] = useState({ parent: initial.parent ?? "", dependencies: initial.dependencies ?? [], labels: (initial.labels ?? []).join(", ") });
    const [body, setBody] = useState("");
    const [mentions, setMentions] = useState([]);
    const [subtask, setSubtask] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const id = task._id;

    async function perform(action, refresh = true) {
        setPending(true);
        setError("");
        try {
            await action();
            if (refresh) setTask((await getTask(id)).data.data);
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Could not update task.");
        } finally {
            setPending(false);
        }
    }

    const children = task.siblings.filter((entry) => entry.parent === id);
    const siblings = task.siblings.filter((entry) => entry.parent !== id);
    return (
        <div className="app-page">
            <Link className="text-sm font-medium text-primary hover:underline" to={`/dashboard/projects/${task.project}`}>{task.projectName}</Link>
            <PageHeader title={task.title} description={task.archived ? "This task belongs to an archived project." : task.description} />
            {error && <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">{error}</div>}
            <DashboardPanel title="Task summary">
                <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
                    <div><dt className="text-muted">Status</dt><dd>{task.status}</dd></div>
                    {task.kind === "bug" && <div><dt className="text-muted">Type</dt><dd>Bug</dd></div>}
                    {task.storyPoints != null && <div><dt className="text-muted">Story points</dt><dd>{task.storyPoints}</dd></div>}
                    <div><dt className="text-muted">Priority</dt><dd className="capitalize">{task.priority}</dd></div>
                    <div><dt className="text-muted">Assignee</dt><dd>{project.assignees?.find(({ _id }) => _id === task.assignee)?.name || "Unassigned"}</dd></div>
                    <div><dt className="text-muted">Due date</dt><dd>{formatDueDate(task.dueDate)}</dd></div>
                </dl>
                {task.canEdit && <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    Move to <select className="field" value={task.status} disabled={pending}
                        onChange={(e) => perform(() => updateTask(id, { status: e.target.value }))}>
                        {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
                    </select>
                </label>}
            </DashboardPanel>

            <TimeTracking task={task} />
            <TaskGitHub id={task._id} />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <DashboardPanel title="Subtasks and dependencies">
                    {children.length > 0 && <ul className="mb-3 space-y-1 text-sm text-primary">
                        {children.map((entry) => <li key={entry._id}><Link className="hover:underline" to={`/dashboard/tasks/${entry._id}`}>{entry.title}</Link> <span className="text-muted">· {entry.status}</span></li>)}
                    </ul>}
                    {task.canEdit && <form className="mb-4 flex flex-wrap gap-2" onSubmit={(event) => {
                        event.preventDefault();
                        void perform(async () => {
                            await createTask({ title: subtask, project: task.project, parent: id, dueDate: task.dueDate.slice(0, 10) });
                            setSubtask("");
                        });
                    }}>
                        <input aria-label="Subtask title" placeholder="Subtask title" className="field flex-1" required maxLength={240}
                            value={subtask} onChange={(event) => setSubtask(event.target.value)} />
                        <Button type="submit" disabled={pending}>Add subtask</Button>
                    </form>}
                    <form className="space-y-3" onSubmit={(event) => {
                        event.preventDefault();
                        void perform(() => updateTask(id, { ...links, parent: links.parent || null, labels: links.labels.split(",").map((value) => value.trim()).filter(Boolean) }));
                    }}>
                        <label className="grid gap-1 text-sm">Parent task <select className="field" value={links.parent} disabled={!task.canEdit}
                            onChange={(event) => setLinks({ ...links, parent: event.target.value })}>
                            <option value="">No parent</option>
                            {siblings.map((entry) => <option key={entry._id} value={entry._id}>{entry.title}</option>)}
                        </select></label>
                        <label className="grid gap-1 text-sm">Depends on <select className="field" multiple value={links.dependencies} disabled={!task.canEdit}
                            onChange={(event) => setLinks({ ...links, dependencies: [...event.target.selectedOptions].map((item) => item.value) })}>
                            {siblings.map((entry) => <option key={entry._id} value={entry._id}>{entry.title}</option>)}
                        </select></label>
                        <label className="grid gap-1 text-sm">Labels, separated by commas <input className="field" value={links.labels} readOnly={!task.canEdit} onChange={(event) => setLinks({ ...links, labels: event.target.value })} /></label>
                        {task.canEdit && <Button disabled={pending} type="submit">Save task links</Button>}
                    </form>
                </DashboardPanel>

                <DashboardPanel title="Checklist">
                    {!list.length && <p className="mb-2 text-sm text-muted">No checklist items.</p>}
                    <form className="space-y-2" onSubmit={(event) => {
                        event.preventDefault();
                        void perform(() => saveChecklist(id, list));
                    }}>
                        {list.map((item, index) => <div key={index} className="flex items-center gap-2">
                            <input type="checkbox" aria-label={`Complete checklist item ${index + 1}`} disabled={!task.canEdit} checked={item.done}
                                onChange={(e) => setList(list.map((entry, i) => i === index ? { ...entry, done: e.target.checked } : entry))} />
                            <input className="field min-w-0 flex-1" aria-label={`Checklist item ${index + 1}`} required value={item.title} maxLength={160} readOnly={!task.canEdit}
                                onChange={(e) => setList(list.map((entry, i) => i === index ? { ...entry, title: e.target.value } : entry))} />
                            {task.canEdit && <Button variant="secondary" onClick={() => setList(list.filter((_, i) => i !== index))}>Remove</Button>}
                        </div>)}
                        {task.canEdit && <div className="flex flex-wrap gap-2">
                            <Button variant="secondary" disabled={list.length >= 40} onClick={() => setList([...list, { title: "", done: false }])}>Add checklist item</Button>
                            <Button type="submit" disabled={pending}>Save checklist</Button>
                        </div>}
                    </form>
                </DashboardPanel>
            </div>

            <DashboardPanel title="Comments">
                <ul className="space-y-3">
                    {(task.comments ?? []).map((comment) => <li key={comment.id} className="rounded-lg border border-border p-3 text-sm">
                        <div className="flex flex-wrap justify-between gap-2">
                            <span className="font-medium">{task.names[comment.author] || "Former member"} · {formatDate(comment.createdAt)}</span>
                            {!task.archived && (comment.author === userId || task.canManage) && <button type="button" className="text-danger" disabled={pending}
                                onClick={() => perform(() => deleteTaskComment(id, comment.id))}>Remove comment</button>}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap">{comment.body}</p>
                        {comment.mentions.length > 0 && <p className="mt-1 text-primary">{comment.mentions.map((person) => `@${task.names[person] ?? "member"}`).join(" ")}</p>}
                    </li>)}
                </ul>
                {!task.archived && <form className="mt-3 max-w-2xl space-y-2" onSubmit={(event) => {
                    event.preventDefault();
                    void perform(async () => {
                        await addTaskComment(id, { body, mentions });
                        setBody("");
                        setMentions([]);
                    });
                }}>
                    <label className="grid gap-1 text-sm">Comment <textarea className="field" required maxLength={2000} value={body} onChange={(event) => setBody(event.target.value)} /></label>
                    <label className="grid gap-1 text-sm">Mention project members <select className="field" multiple value={mentions} onChange={(event) => setMentions([...event.target.selectedOptions].map((option) => option.value))}>
                        {project.assignees?.map((person) => <option key={person._id} value={person._id}>{person.name}</option>)}
                    </select></label>
                    <Button type="submit" disabled={pending}>Post comment</Button>
                </form>}
            </DashboardPanel>

            <DashboardPanel title="Attachments" description="PDF, PNG, JPEG or UTF-8 text, up to 256 KiB per file.">
                <ul className="space-y-2">
                    {task.attachments.map((file) => <li key={file.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <Button variant="secondary" disabled={pending} onClick={() => perform(async () => {
                            const { data } = await downloadTaskAttachment(id, file.id);
                            const url = URL.createObjectURL(data);
                            const anchor = document.createElement("a");
                            anchor.href = url;
                            anchor.download = file.name;
                            anchor.click();
                            setTimeout(() => URL.revokeObjectURL(url), 1000);
                        }, false)}>{file.name}</Button>
                        <span className="text-muted">{file.size} bytes</span>
                        {task.canEdit && <button className="text-danger" type="button" disabled={pending}
                            onClick={() => perform(() => deleteTaskAttachment(id, file.id))}>Remove attachment</button>}
                    </li>)}
                </ul>
                {task.canEdit && <label className="mt-3 grid gap-1 text-sm">Upload attachment <input className="field max-w-full" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" disabled={pending}
                    onChange={(event) => {
                        const file = event.target.files[0];
                        event.target.value = "";
                        if (file) void perform(async () => {
                            if (file.size > 256 * 1024) throw new Error("Attachments must be at most 256 KiB.");
                            await uploadTaskAttachment(id, { name: file.name, data: await fileData(file) });
                        });
                    }} /></label>}
            </DashboardPanel>

            <DashboardPanel title="Task history">
                {task.history?.length ? <ol className="space-y-2 text-sm text-muted">
                    {[...task.history].reverse().map((entry, index) => <li key={index}>
                        <strong className="text-text">{task.names[entry.actor] || "Former member"}</strong> · {entry.action}{entry.detail ? ` · ${entry.detail}` : ""} · {formatDate(entry.createdAt)}
                    </li>)}
                </ol> : <p className="text-sm text-muted">No recorded changes yet.</p>}
            </DashboardPanel>
        </div>
    );
}
