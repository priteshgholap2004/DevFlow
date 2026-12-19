import { AlertCircle, CalendarClock } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardPanel from "../../../components/common/DashboardPanel";
import { cn, formatDate } from "../../../lib/utils";

function UpcomingDeadlines({ deadlines = [], loading = false }) {
  return (
    <DashboardPanel
      title="Upcoming Deadlines"
      description="Stay ahead of due dates and overdue tasks."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading deadlines...</p>
      ) : deadlines.length === 0 ? (
        <p className="py-6 text-sm text-muted">
          No upcoming task deadlines.
        </p>
      ) : (
        <div className="space-y-3">
          {deadlines.map((item) => (
            <Link
              key={item._id}
              to={
                item.projectId
                  ? `/dashboard/projects/${item.projectId}`
                  : "/dashboard/tasks"
              }
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border p-3.5 transition",
                item.isOverdue
                  ? "border-danger/30 bg-danger/5 hover:border-danger/50"
                  : "border-border bg-background hover:border-primary/35"
              )}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <div
                  className={cn(
                    "mt-0.5 rounded-lg p-1.5",
                    item.isOverdue
                      ? "bg-danger/15 text-danger"
                      : "bg-info/15 text-info"
                  )}
                >
                  {item.isOverdue ? (
                    <AlertCircle size={15} />
                  ) : (
                    <CalendarClock size={15} />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {item.projectName}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                {item.isOverdue ? (
                  <span className="inline-block rounded-full bg-danger/15 px-2.5 py-0.5 text-[11px] font-semibold text-danger">
                    Overdue
                  </span>
                ) : (
                  <span className="inline-block rounded-full bg-warning/15 px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                    Due Soon
                  </span>
                )}
                <p className="mt-1 text-xs text-muted tabular-nums">
                  {formatDate(item.dueDate)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardPanel>
  );
}

export default UpcomingDeadlines;
