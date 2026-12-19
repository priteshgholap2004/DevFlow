import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "../../../components/ui/Avatar";
import { cn, formatDueDate } from "../../../lib/utils";

const statusStyles = {
  Active: "bg-success/12 text-success",
  Review: "bg-warning/15 text-warning",
  Completed: "bg-info/12 text-info",
};

function ProjectItem({
  _id,
  name,
  description,
  subtitle,
  progress,
  status,
  dueDate,
  tasks = 0,
  teamMembers = [],
}) {
  const content = (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-background p-4 transition-all duration-200 hover:border-primary/40 hover:bg-card hover:shadow-card">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-text sm:text-base">
              {name}
            </h3>

            <p className="mt-1 line-clamp-2 text-xs text-muted">
              {description || subtitle}
            </p>
          </div>

          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
              statusStyles[status] || statusStyles.Active
            )}
          >
            {status}
          </span>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">Progress</span>
            <span className="font-semibold text-text tabular-nums">
              {progress}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-hover">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <div className="flex -space-x-2">
          {teamMembers.length > 0 ? (
            teamMembers.slice(0, 4).map((member) => (
              <div
                key={member._id}
                className="rounded-full ring-2 ring-card"
                title={member.name}
              >
                <Avatar
                  name={member.name}
                  image={member.avatar}
                  size="sm"
                />
              </div>
            ))
          ) : (
            <span className="text-xs text-muted">{tasks} tasks</span>
          )}
        </div>

        {dueDate && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted tabular-nums">
            <CalendarDays size={13} />
            <span>{formatDueDate(dueDate)}</span>
          </span>
        )}
      </div>
    </div>
  );

  if (_id) {
    return (
      <Link to={`/dashboard/projects/${_id}`} className="block h-full min-w-0">
        {content}
      </Link>
    );
  }

  return content;
}

export default ProjectItem;
