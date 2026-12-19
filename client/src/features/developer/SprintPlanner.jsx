import { useState } from "react";
import { addDeveloper, deleteDeveloper, patchDeveloper, saveDeveloper } from "../../api/developerApi";
import DashboardPanel from "../../components/common/DashboardPanel";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { formatDueDate } from "../../lib/utils";
import { DeveloperLoad, DeveloperPagination } from "./DeveloperControls";
import useDeveloperData, { developerError } from "./useDeveloperData";
import WorkList from "./WorkList";

function SprintEditor({ project, sprint, onClose, onSaved }) {
    const [fields, setFields] = useState({
        name: sprint?.name ?? "", goal: sprint?.goal ?? "",
        startDate: sprint?.startDate.slice(0, 10) ?? "", endDate: sprint?.endDate.slice(0, 10) ?? "",
    });
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const title = sprint ? "Edit sprint" : "Plan sprint";
    async function save(event) {
        event.preventDefault();
        setPending(true);
        setError("");
        try {
            const response = sprint ? await saveDeveloper(project, `sprints/${sprint._id}`, fields) : await addDeveloper(project, "sprints", fields);
            onSaved(response.data.data);
        } catch (err) {
            setError(developerError(err));
            setPending(false);
        }
    }
    return <Modal open onClose={pending ? () => {} : onClose} label={title}>
        <form className="grid w-[calc(100vw-2rem-2px)] max-w-lg gap-3 p-4 sm:p-6" onSubmit={save}>
            <h2 className="text-lg font-semibold">{title}</h2>
            <label className="grid gap-1 text-sm">Sprint name<input className="field" data-dialog-focus required maxLength={120}
                value={fields.name} onChange={(event) => setFields({ ...fields, name: event.target.value })} /></label>
            <label className="grid gap-1 text-sm">Goal<textarea className="field" rows={3} maxLength={800}
                value={fields.goal} onChange={(event) => setFields({ ...fields, goal: event.target.value })} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid min-w-0 gap-1 text-sm">Sprint start<input className="field min-w-0" type="date" required
                    value={fields.startDate} onChange={(event) => setFields({ ...fields, startDate: event.target.value })} /></label>
                <label className="grid min-w-0 gap-1 text-sm">Sprint end<input className="field min-w-0" type="date" required min={fields.startDate}
                    value={fields.endDate} onChange={(event) => setFields({ ...fields, endDate: event.target.value })} /></label>
            </div>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" disabled={pending} onClick={onClose}>Cancel</Button>
                <Button type="submit" disabled={pending}>Save sprint</Button>
            </div>
        </form>
    </Modal>;
}

export default function SprintPlanner({ project, canManage, revision, refresh }) {
    const [group, setGroup] = useState("open");
    const [selection, setSelection] = useState("");
    const [page, setPage] = useState(1);
    const [editor, setEditor] = useState(null);
    const [confirmation, setConfirmation] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const list = useDeveloperData(project, `sprints?state=${group}&page=${page}`, revision);
    const open = useDeveloperData(project, group === "open" ? null : "sprints?state=open", revision);
    const sprints = list?.result?.data ?? [];
    const openSprints = group === "open" ? sprints : open?.result?.data ?? [];
    const chosen = sprints.find(({ _id }) => _id === selection)?._id ?? sprints[0]?._id;
    const detail = useDeveloperData(project, chosen ? `sprints/${chosen}` : null, revision);
    const sprint = detail?.result?.data;
    const totals = sprint?.totals;
    const label = confirmation === "delete" ? "Delete sprint" : "Complete sprint";

    async function transition(action) {
        setPending(true);
        setError("");
        try {
            if (action === "delete") {
                await deleteDeveloper(project, `sprints/${chosen}`);
                setSelection("");
            } else {
                await patchDeveloper(project, `sprints/${chosen}/state`, { state: action });
                if (action === "completed") {
                    setGroup("completed");
                    setPage(1);
                    setSelection(chosen);
                }
            }
            setConfirmation("");
            refresh();
        } catch (err) {
            setError(developerError(err));
        } finally {
            setPending(false);
        }
    }

    return <>
        <DashboardPanel title="Sprints">
            <div className="mb-3 flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-sm">Sprint status
                    <select className="field" value={group} onChange={(event) => { setGroup(event.target.value); setPage(1); setSelection(""); setError(""); }}>
                        <option value="open">Planned and active</option><option value="completed">Completed</option>
                    </select>
                </label>
                {sprints.length > 0 && <label className="grid min-w-0 max-w-full gap-1 text-sm">Sprint
                    <select className="field max-w-full sm:w-64" value={chosen} onChange={(event) => { setSelection(event.target.value); setError(""); }}>
                        {sprints.map(({ _id, name, state }) => <option key={_id} value={_id}>{name} ({state})</option>)}
                    </select>
                </label>}
                {canManage && <Button onClick={() => setEditor({})}>Plan sprint</Button>}
            </div>
            <DeveloperLoad state={list} retry={refresh} label="sprints" />
            {list?.result && !sprints.length && <p className="text-sm text-muted">No sprints match this view.</p>}
            <DeveloperPagination page={page} setPage={setPage} hasMore={list?.result?.hasMore} />
            {chosen && <DeveloperLoad state={detail} retry={refresh} label="sprint details" />}
            {sprint && <div className="mt-4 grid gap-2 rounded-lg border border-border p-3">
                <h3 className="break-words font-semibold">{sprint.name}</h3>
                <p className="text-sm text-muted"><span className="capitalize">{sprint.state}</span> · {formatDueDate(sprint.startDate)} – {formatDueDate(sprint.endDate)}</p>
                {sprint.goal && <p className="whitespace-pre-wrap break-words text-sm">{sprint.goal}</p>}
                {totals && <p className="text-sm font-medium" aria-label="Sprint totals">{totals.completedCount} of {totals.taskCount} tasks done · {totals.completedPoints} of {totals.committedPoints} points done</p>}
                {canManage && sprint.state !== "completed" && <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => setEditor({ sprint })}>Edit sprint</Button>
                    {sprint.state === "planned" && <Button disabled={pending} onClick={() => transition("active")}>Start sprint</Button>}
                    {sprint.state === "active" && <Button disabled={pending} onClick={() => { setError(""); setConfirmation("completed"); }}>Complete sprint</Button>}
                    {sprint.state === "planned" && totals?.taskCount === 0 && <Button variant="secondary" onClick={() => { setError(""); setConfirmation("delete"); }}>Delete sprint</Button>}
                </div>}
            </div>}
            {error && !confirmation && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        </DashboardPanel>
        {sprint && <WorkList key={chosen} project={project} view="sprint" sprintId={chosen}
            revision={revision} onChanged={refresh} openSprints={openSprints} />}
        {editor && <SprintEditor project={project} sprint={editor.sprint} onClose={() => setEditor(null)} onSaved={(item) => {
            setEditor(null); setGroup("open"); setPage(1); setSelection(item._id); refresh();
        }} />}
        {confirmation && <Modal open label={label} onClose={() => { if (!pending) setConfirmation(""); }}>
            <div className="grid w-[calc(100vw-2rem-2px)] max-w-md gap-3 p-5">
                <h2 className="font-semibold">{label}</h2>
                <p className="break-words text-sm text-muted">{confirmation === "delete" ? `Delete the empty sprint “${sprint?.name}”?`
                    : "Unfinished tasks will return to the backlog. Completed tasks and sprint totals will be recorded."}</p>
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" disabled={pending} onClick={() => setConfirmation("")}>Cancel</Button>
                    <Button variant={confirmation === "delete" ? "danger" : "primary"} disabled={pending} onClick={() => transition(confirmation)}>{label}</Button>
                </div>
            </div>
        </Modal>}
    </>;
}
