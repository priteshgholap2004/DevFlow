import { CalendarDays, FolderKanban, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import ActionMenu from "../../../components/ui/ActionMenu";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDate } from "../../../lib/utils";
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
}) {
    const projectName = task.project?.name;
    const projectId = task.project?._id;
    const assignee = task.assignee;

    return (
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-card transition-all duration-200 hover:border-primary/30 sm:p-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h3
                        className={cn(
                            "text-sm font-semibold text-text sm:text-base",
                            task.status === "Done" && "line-through text-muted"
                        )}
                    >
                        {task.title}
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
                        <span>Due {formatDate(task.dueDate)}</span>
                    </span>
                </div>
            </div>

            <div className="flex items-center justify-between gap-3 md:justify-end">
                <select
                    value={task.status}
                    onChange={(e) => onStatusChange(task._id, e.target.value)}
                    aria-label={`Change status for ${task.title}`}
                    className="rounded-full border border-border bg-elevated/80 px-3.5 py-1.5 text-xs font-medium text-text outline-none transition focus:border-primary"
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
            </div>
        </div>
    );
}

export default TaskRow;
