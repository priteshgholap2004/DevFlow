import { CalendarDays } from "lucide-react";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDate } from "../../../lib/utils";

const priorityStyles = {
  high: "bg-danger/10 text-danger",
  medium: "bg-warning/10 text-warning",
  low: "bg-success/10 text-success",
};

function TaskItem({ title, dueDate, due, priority, projectName, assignee }) {
  const formattedDue = dueDate ? formatDate(dueDate) : due;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-elevated/50 p-4 transition-all duration-200 hover:border-primary/30 hover:bg-surface sm:flex-row sm:items-center sm:justify-between"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "h-2.5 w-2.5 shrink-0 rounded-full",
            priority === "high" && "bg-danger",
            priority === "medium" && "bg-warning",
            priority === "low" && "bg-success"
          )}
        />

        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-text sm:text-base">
            {title}
          </h3>

          <p className="mt-0.5 truncate text-xs text-muted capitalize">
            {projectName ? `${projectName} · ` : ""}
            {priority} Priority
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted sm:shrink-0">
        {assignee?.name && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2 py-0.5 border border-border">
            <Avatar name={assignee.name} image={assignee.avatar} size="sm" />
            <span className="max-w-[90px] truncate text-text">
              {assignee.name}
            </span>
          </span>
        )}
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
            priorityStyles[priority]
          )}
        >
          {priority}
        </span>
        <div className="flex items-center gap-1.5 tabular-nums">
          <CalendarDays size={14} />
          <span>{formattedDue}</span>
        </div>
      </div>
    </div>
  );
}

export default TaskItem;
