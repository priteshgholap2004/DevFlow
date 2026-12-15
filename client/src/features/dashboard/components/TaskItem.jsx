import { CalendarDays } from "lucide-react";
import { cn, formatDate } from "../../../lib/utils";

const priorityStyles = {
  high: "bg-red-500/10 text-red-400",
  medium: "bg-yellow-500/10 text-yellow-400",
  low: "bg-green-500/10 text-green-400",
};

function TaskItem({ title, dueDate, due, priority, projectName }) {
  const formattedDue = dueDate ? formatDate(dueDate) : due;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-xl border border-border bg-background p-4 transition-all duration-200 hover:border-primary/30"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "h-3 w-3 shrink-0 rounded-full",
            priority === "high" && "bg-red-400",
            priority === "medium" && "bg-yellow-400",
            priority === "low" && "bg-green-400"
          )}
        />

        <div className="min-w-0">
          <h3 className="truncate font-medium text-text">{title}</h3>

          <p className="mt-1 text-xs text-muted capitalize">
            {projectName ? `${projectName} · ` : ""}
            {priority} Priority
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 text-sm text-muted">
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
            priorityStyles[priority]
          )}
        >
          {priority}
        </span>
        <div className="flex items-center gap-1.5">
          <CalendarDays size={16} />
          <span>{formattedDue}</span>
        </div>
      </div>
    </div>
  );
}

export default TaskItem;
