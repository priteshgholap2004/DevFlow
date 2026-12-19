import { CalendarDays } from "lucide-react";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDueDate } from "../../../lib/utils";
import {
  PRIORITY_BADGE_STYLES,
  STATUS_BADGE_STYLES,
} from "../../task/constants/taskOptions";

function TaskItem({
  title,
  dueDate,
  due,
  priority,
  status = "Todo",
  projectName,
  assignee,
  isOverdue = false,
}) {
  const formattedDue = dueDate ? formatDueDate(dueDate) : due;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-background p-4 transition-all duration-200 hover:border-primary/35 hover:bg-card sm:flex-row sm:items-center sm:justify-between"
      )}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-text">
            {title}
          </h3>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize",
              PRIORITY_BADGE_STYLES[priority] || PRIORITY_BADGE_STYLES.medium
            )}
          >
            {priority}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
              STATUS_BADGE_STYLES[status] || STATUS_BADGE_STYLES.Todo
            )}
          >
            {status}
          </span>
        </div>

        {projectName && (
          <p className="truncate text-xs text-muted">{projectName}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted sm:shrink-0">
        {assignee?.name ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5">
            <Avatar name={assignee.name} image={assignee.avatar} size="sm" />
            <span className="max-w-[90px] truncate text-text">
              {assignee.name}
            </span>
          </span>
        ) : (
          <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] text-muted">
            Unassigned
          </span>
        )}

        <div
          className={cn(
            "flex items-center gap-1.5 tabular-nums",
            isOverdue && "font-medium text-danger"
          )}
        >
          <CalendarDays size={14} />
          <span>{formattedDue}</span>
        </div>
      </div>
    </div>
  );
}

export default TaskItem;
