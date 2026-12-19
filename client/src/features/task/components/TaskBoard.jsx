import { CalendarDays, FolderKanban, Pencil, Trash2 } from "lucide-react";
import ActionMenu from "../../../components/ui/ActionMenu";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDate } from "../../../lib/utils";
import {
    PRIORITY_BADGE_STYLES,
    STATUS_BADGE_STYLES,
    TASK_STATUSES,
} from "../constants/taskOptions";

const COLUMN_DOT_COLORS = {
    Todo: "bg-info",
    "In Progress": "bg-primary",
    Review: "bg-warning",
    Done: "bg-success",
};

function TaskBoard({ tasks, onStatusChange, onEdit, onDelete }) {
    return (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {TASK_STATUSES.map((columnStatus) => {
                const columnTasks = tasks.filter(
                    (task) => task.status === columnStatus
                );

                return (
                    <div
                        key={columnStatus}
                        className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-card"
                    >
                        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                            <div className="flex items-center gap-2">
                                <span
                                    className={cn(
                                        "h-2.5 w-2.5 rounded-full",
                                        COLUMN_DOT_COLORS[columnStatus]
                                    )}
                                />
                                <span
                                    className={cn(
                                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                        STATUS_BADGE_STYLES[columnStatus]
                                    )}
                                >
                                    {columnStatus}
                                </span>
                            </div>

                            <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-muted tabular-nums">
                                {columnTasks.length}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {columnTasks.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-border bg-background/60 p-5 text-center text-xs text-muted">
                                    No tasks
                                </div>
                            ) : (
                                columnTasks.map((task) => (
                                    <article
                                        key={task._id}
                                        className="space-y-3 rounded-xl border border-border bg-background p-4 transition hover:border-primary/35"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="text-sm font-semibold text-text">
                                                {task.title}
                                            </h3>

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

                                        {task.description && (
                                            <p className="line-clamp-2 text-xs text-muted">
                                                {task.description}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                                            <span
                                                className={cn(
                                                    "rounded-full px-2.5 py-0.5 font-medium capitalize",
                                                    PRIORITY_BADGE_STYLES[task.priority]
                                                )}
                                            >
                                                {task.priority}
                                            </span>

                                            <span className="inline-flex items-center gap-1 tabular-nums">
                                                <CalendarDays size={13} />
                                                {formatDate(task.dueDate)}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-2">
                                            {task.project?.name ? (
                                                <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
                                                    <FolderKanban size={13} className="shrink-0 text-primary" />
                                                    <span className="truncate">
                                                        {task.project.name}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span />
                                            )}

                                            {task.assignee?.name && (
                                                <Avatar
                                                    name={task.assignee.name}
                                                    image={task.assignee.avatar}
                                                    size="sm"
                                                />
                                            )}
                                        </div>

                                        <select
                                            value={task.status}
                                            onChange={(e) =>
                                                onStatusChange(
                                                    task._id,
                                                    e.target.value
                                                )
                                            }
                                            aria-label={`Move ${task.title}`}
                                            className="w-full rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-text outline-none focus:border-primary"
                                        >
                                            {TASK_STATUSES.map((option) => (
                                                <option key={option} value={option}>
                                                    {option}
                                                </option>
                                            ))}
                                        </select>
                                    </article>
                                ))
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default TaskBoard;
