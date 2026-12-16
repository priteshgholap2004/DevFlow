import { Link } from "react-router-dom";
import { cn } from "../../../lib/utils";

const statusColors = {
  active: "bg-success",
  review: "bg-warning",
  completed: "bg-primary",
};

function ProjectItem({
  _id,
  name,
  description,
  subtitle,
  progress,
  status,
}) {
  const normalizedStatus = (status || "active").toLowerCase();

  const content = (
    <div className="rounded-2xl border border-border bg-elevated/50 p-4 transition-all duration-200 hover:border-primary/30 hover:bg-surface">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-text sm:text-base">
            {name}
          </h3>

          <p className="mt-0.5 truncate text-xs text-muted sm:text-sm">
            {description || subtitle}
          </p>
        </div>

        <span className="shrink-0 text-sm font-semibold text-text tabular-nums">
          {progress}%
        </span>
      </div>

      <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-hover">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            statusColors[normalizedStatus]
          )}
        />

        <span className="text-xs font-medium capitalize text-muted">
          {status}
        </span>
      </div>
    </div>
  );

  if (_id) {
    return (
      <Link to={`/dashboard/projects/${_id}`} className="block">
        {content}
      </Link>
    );
  }

  return content;
}

export default ProjectItem;
