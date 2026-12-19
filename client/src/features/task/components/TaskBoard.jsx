import { useState } from "react";
import { ArrowDown, ArrowUp, CalendarDays, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import ActionMenu from "../../../components/ui/ActionMenu";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDueDate } from "../../../lib/utils";
import { PRIORITY_BADGE_STYLES, STATUS_BADGE_STYLES, TASK_STATUSES } from "../constants/taskOptions";

const rank = (task) => task.position ?? new Date(task.createdAt ?? 0).getTime();
const group = (task) => task.project?._id ?? "";

export default function TaskBoard({ tasks, onStatusChange, onMove, onEdit, onDelete, moving = false, readOnly = false }) {
    const [dragged, setDragged] = useState(null);
    const [target, setTarget] = useState(null);

    function drop(event, status, before) {
        event.preventDefault();
        event.stopPropagation();
        const source = tasks.find((task) => task._id === dragged);
        setDragged(null);
        setTarget(null);
        if (readOnly || moving || !source || source._id === before?._id) return;
        void onMove(source._id, status, before && group(source) === group(before) ? before._id : null);
    }

    return (
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {TASK_STATUSES.map((status) => {
                const column = tasks.filter((task) => task.status === status).sort((a, b) =>
                    group(a).localeCompare(group(b)) || rank(a) - rank(b) || a._id.localeCompare(b._id));
                return (
                    <section key={status} aria-label={`${status} column`} className={cn(
                        "min-w-0 rounded-xl border border-border bg-elevated p-3",
                        target === status && "border-primary"
                    )} onDragOver={(event) => {
                        if (dragged && !moving) { event.preventDefault(); setTarget(status); }
                    }} onDrop={(event) => drop(event, status)}>
                        <header className="mb-3 flex items-center justify-between border-b border-border pb-2">
                            <h2 className={cn("rounded-full px-2 py-1 text-xs font-semibold", STATUS_BADGE_STYLES[status])}>{status}</h2>
                            <span className="text-xs text-muted tabular-nums">{column.length}</span>
                        </header>
                        <div className="min-h-16 space-y-3">
                            {!column.length && <p className="p-3 text-center text-sm text-muted">No tasks</p>}
                            {column.map((task, index) => {
                                const previous = column[index - 1];
                                const next = column[index + 1];
                                const afterNext = column[index + 2];
                                return (
                                    <article key={task._id} draggable={!moving && !readOnly} className={cn(
                                        "min-w-0 space-y-3 rounded-lg border border-border bg-card p-3 shadow-card",
                                        target === task._id && "border-primary"
                                    )} onDragStart={(event) => {
                                        if (event.target.tagName === "A") {
                                            event.preventDefault();
                                            return;
                                        }
                                        event.dataTransfer.setData("text/plain", task._id);
                                        event.dataTransfer.effectAllowed = "move";
                                        setDragged(task._id);
                                    }} onDragEnd={() => { setDragged(null); setTarget(null); }}
                                        onDragOver={(event) => {
                                            if (!dragged || moving) return;
                                            event.preventDefault();
                                            event.stopPropagation();
                                            setTarget(task._id);
                                        }} onDrop={(event) => drop(event, status, task)}>
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="text-sm font-semibold"><Link className="hover:text-primary hover:underline" draggable={false}
                                                to={`/dashboard/tasks/${task._id}`}>{task.title}</Link></h3>
                                            {!readOnly && <ActionMenu items={[
                                                { label: "Edit", icon: <Pencil size={15} />, onClick: () => onEdit(task) },
                                                { label: "Delete", icon: <Trash2 size={15} />, onClick: () => onDelete(task) },
                                            ]} />}
                                        </div>
                                        {task.description && <p className="line-clamp-2 text-xs text-muted">{task.description}</p>}
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                                            <span className={cn("rounded-full px-2 py-0.5 capitalize", PRIORITY_BADGE_STYLES[task.priority])}>{task.priority}</span>
                                            <span className="flex items-center gap-1"><CalendarDays size={14} aria-hidden="true" /> {formatDueDate(task.dueDate)}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 text-xs text-muted">
                                            <span className="min-w-0 truncate">{task.project?.name}</span>
                                            {task.assignee && <Avatar name={task.assignee.name} image={task.assignee.avatar} size="sm" />}
                                        </div>
                                        {!readOnly && <div className="flex flex-wrap items-center gap-1">
                                            <select aria-label={`Move ${task.title}`} value={task.status} disabled={moving} className="field min-w-0 flex-1 py-1"
                                                onChange={(event) => onStatusChange(task._id, event.target.value)}>
                                                {TASK_STATUSES.map((option) => <option key={option}>{option}</option>)}
                                            </select>
                                            <button type="button" className="icon-button h-8 w-8" disabled={moving || !previous || group(task) !== group(previous)}
                                                aria-label={`Move ${task.title} up`} onClick={() => onMove(task._id, status, previous._id)}><ArrowUp size={16} /></button>
                                            <button type="button" className="icon-button h-8 w-8" disabled={moving || !next || group(task) !== group(next)}
                                                aria-label={`Move ${task.title} down`} onClick={() => onMove(task._id, status, afterNext && group(task) === group(afterNext) ? afterNext._id : null)}><ArrowDown size={16} /></button>
                                        </div>}
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
