import { useState } from "react";
import { Link } from "react-router-dom";
import { patchDeveloper } from "../../api/developerApi";
import Button from "../../components/ui/Button";
import DashboardPanel from "../../components/common/DashboardPanel";
import { formatDueDate } from "../../lib/utils";
import { DeveloperLoad, DeveloperPagination } from "./DeveloperControls";
import useDeveloperData, { developerError } from "./useDeveloperData";

function WorkRow({ task, project, openSprints, onChanged }) {
    const [points, setPoints] = useState(task.storyPoints ?? "");
    const [sprint, setSprint] = useState(task.sprint?._id ?? "");
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const initialSprint = task.sprint?._id ?? "";
    const changedPoints = String(points) !== String(task.storyPoints ?? "");
    const changedSprint = sprint !== initialSprint;
    async function save(event) {
        event.preventDefault();
        setPending(true);
        setError("");
        const changes = {};
        if (task.canEstimate && changedPoints) changes.storyPoints = points === "" ? null : Number(points);
        if (task.canSchedule && changedSprint) changes.sprintId = sprint || null;
        try {
            await patchDeveloper(project, `work/${task._id}`, changes);
            onChanged();
        } catch (err) {
            setError(developerError(err));
            setPending(false);
        }
    }
    return <li className="flex flex-wrap items-start justify-between gap-3 py-3">
        <div className="min-w-0 flex-1 basis-56 break-words">
            <Link className="font-medium text-primary hover:underline" to={`/dashboard/tasks/${task._id}`}>{task.title}</Link>
            <p className="mt-0.5 text-xs text-muted">
                {task.kind === "bug" ? "Bug" : "Task"} · {task.status} · <span className="capitalize">{task.priority}</span> · Due {formatDueDate(task.dueDate)}
            </p>
            {!task.canSchedule && task.sprint && <p className="mt-1 text-xs text-muted">{task.sprint.name}</p>}
            {!task.canEstimate && <p className="mt-1 text-xs text-muted">{task.storyPoints ?? "Unestimated"}{task.storyPoints != null && " points"}</p>}
        </div>
        {(task.canEstimate || task.canSchedule) && <form className="flex max-w-full flex-wrap items-end gap-2" onSubmit={save}>
            {task.canEstimate && <label className="grid gap-1 text-xs">Points
                <input className="field w-20" aria-label={`Points for ${task.title}`} type="number" step="1" min="0" max="100"
                    value={points} onChange={(event) => setPoints(event.target.value)} disabled={pending} />
            </label>}
            {task.canSchedule && <label className="grid min-w-0 max-w-full gap-1 text-xs">Sprint
                <select className="field w-44 max-w-full" aria-label={`Sprint for ${task.title}`}
                    value={sprint} onChange={(event) => setSprint(event.target.value)} disabled={pending}>
                    <option value="">Backlog</option>
                    {openSprints.map(({ _id, name }) => <option key={_id} value={_id}>{name}</option>)}
                    {task.sprint && !openSprints.some(({ _id }) => _id === task.sprint._id) &&
                        <option value={task.sprint._id}>{task.sprint.name}</option>}
                </select>
            </label>}
            <Button variant="secondary" type="submit" disabled={pending || !(changedPoints || changedSprint)}>Save plan</Button>
            {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
        </form>}
    </li>;
}

export default function WorkList({ project, view, sprintId, revision, onChanged, openSprints = [], onCreate }) {
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("all");
    const key = `work?view=${view}&page=${page}&status=${status}${sprintId ? `&sprintId=${sprintId}` : ""}`;
    const state = useDeveloperData(project, key, revision);
    const title = view === "issues" ? "Issues" : view === "sprint" ? "Sprint tasks" : "Backlog";
    return <DashboardPanel title={title}>
        {(view === "issues" || onCreate) && <div className="mb-3 flex flex-wrap items-end gap-3">
            {onCreate && <Button onClick={onCreate}>{view === "issues" ? "Report bug" : "Add backlog task"}</Button>}
            {view === "issues" && <label className="grid gap-1 text-sm">Issue status
                <select className="field" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                    <option value="all">All issues</option><option value="open">Open issues</option><option value="done">Done issues</option>
                </select>
            </label>}
        </div>}
        <DeveloperLoad state={state} retry={onChanged} label="work items" />
        {state?.result && <>
            {state.result.data.length === 0 ? <p className="text-sm text-muted">No work items match this view.</p>
                : <ul className="divide-y divide-border">
                    {state.result.data.map((task) => <WorkRow key={task._id} task={task} project={project} openSprints={openSprints} onChanged={onChanged} />)}
                </ul>}
            <DeveloperPagination page={page} setPage={setPage} hasMore={state.result.hasMore} />
        </>}
    </DashboardPanel>;
}
