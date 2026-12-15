import { CalendarDays, FolderKanban, Pencil, Trash2 } from "lucide-react";
import ActionMenu from "../../../components/ui/ActionMenu";
import { cn, formatDate } from "../../../lib/utils";
import {
    PRIORITY_BADGE_STYLES,
    STATUS_BADGE_STYLES,
    TASK_STATUSES,
} from "../constants/taskOptions";

function TaskBoard({ tasks, onStatusChange, onEdit, onDelete }) {
    return (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {TASK_STATUSES.map((columnStatus) => {
                const columnTasks = tasks.filter(
                    (task) => task.status === columnStatus
                );

                return (
                    <div
                        key={columnStatus}
                        className="flex flex-col rounded-2xl border border-border bg-surface/60 p-4"
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <span
                                className={cn(
                                    "rounded-full px-3 py-1 text-xs font-semibold",
                                    STATUS_BADGE_STYLES[columnStatus]
                                )}
                            >
                                {columnStatus}
                            </span>

                            <span className="text-xs font-medium text-muted">
                                {columnTasks.length}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {columnTasks.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted">
                                    No tasks
                                </div>
                            ) : (
                                columnTasks.map((task) => (
                                    <article
                                        key={task._id}
                                        className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3"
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
                                            <p className="text-xs text-muted line-clamp-2">
                                                {task.description}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                                            <span
                                                className={cn(
                                                    "rounded-full px-2 py-0.5 font-medium capitalize",
                                                    PRIORITY_BADGE_STYLES[task.priority]
                                                )}
                                            >
                                                {task.priority}
                                            </span>

                                            <span className="inline-flex items-center gap-1">
                                                <CalendarDays size={13} />
                                                {formatDate(task.dueDate)}
                                            </span>
                                        </div>

                                        {task.project?.name && (
                                            <div className="flex items-center gap-1.5 text-xs text-muted">
                                                <FolderKanban size={13} />
                                                <span className="truncate">
                                                    {task.project.name}
                                                </span>
                                            </div>
                                        )}

                                        <select
                                            value={task.status}
                                            onChange={(e) =>
                                                onStatusChange(
                                                    task._id,
                                                    e.target.value
                                                )
                                            }
                                            aria-label={`Move ${task.title}`}
                                            className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-text outline-none focus:border-primary"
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
