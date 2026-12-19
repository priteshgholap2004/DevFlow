import { CalendarDays, FolderKanban, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import ActionMenu from "../../../components/ui/ActionMenu";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDueDate } from "../../../lib/utils";
import {
    PRIORITY_BADGE_STYLES,
    STATUS_BADGE_STYLES,
    TASK_STATUSES,
} from "../constants/taskOptions";

function TaskRow({
    task,
    onStatusChange,
    onEdit,
    onDelete,
    showProject = true,
    readOnly = false,
    selection,
}) {
    const projectName = task.project?.name;
    const projectId = task.project?._id;
    const assignee = task.assignee;

    return (
        <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
            {selection && <label className="inline-flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" aria-label={`Select ${task.title}`} checked={selection.checked} onChange={selection.onChange} />
                <span className="sr-only">Select task</span>
            </label>}
            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h3
                        className={cn(
                            "text-sm font-semibold text-text sm:text-base",
                            task.status === "Done" && "line-through text-muted"
                        )}
                    >
                        <Link to={`/dashboard/tasks/${task._id}`} className="hover:text-primary hover:underline">{task.title}</Link>
                    </h3>

                    <span
                        className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
                            PRIORITY_BADGE_STYLES[task.priority]
                        )}
                    >
                        {task.priority}
                    </span>

                    <span
                        className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                            STATUS_BADGE_STYLES[task.status]
                        )}
                    >
                        {task.status}
                    </span>
                </div>

                {task.labels?.length > 0 && <p className="text-xs text-primary">{task.labels.join(" · ")}</p>}

                {task.description && (
                    <p className="line-clamp-2 text-xs text-muted sm:text-sm">
                        {task.description}
                    </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted sm:gap-4">
                    {showProject && projectName && (
                        <Link
                            to={`/dashboard/projects/${projectId}`}
                            className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                        >
                            <FolderKanban size={14} />
                            <span>{projectName}</span>
                        </Link>
                    )}

                    {assignee?.name && (
                        <span className="inline-flex items-center gap-1.5">
                            <Avatar
                                name={assignee.name}
                                image={assignee.avatar}
                                size="sm"
                            />
                            <span className="text-text">{assignee.name}</span>
                        </span>
                    )}

                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <CalendarDays size={14} />
                        <span>Due {formatDueDate(task.dueDate)}</span>
                    </span>
                </div>
            </div>

            {!readOnly && <div className="flex items-center justify-between gap-3 md:justify-end">
                <select
                    value={task.status}
                    onChange={(e) => onStatusChange(task._id, e.target.value)}
                    aria-label={`Change status for ${task.title}`}
                    className="field max-w-full py-1.5"
                >
                    {TASK_STATUSES.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                            {statusOption}
                        </option>
                    ))}
                </select>

                <ActionMenu
                    items={[
                        {
                            label: "Edit",
                            icon: <Pencil size={15} />,
                            onClick: () => onEdit(task),
                        },
                        {
                            label: "Delete",
                            icon: <Trash2 size={15} />,
                            onClick: () => onDelete(task),
                        },
                    ]}
                />
            </div>}
        </div>
    );
}

export default TaskRow;
