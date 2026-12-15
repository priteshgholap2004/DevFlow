import { Link } from "react-router-dom";
import { cn } from "../../../lib/utils";

const statusColors = {
  active: "bg-emerald-500",
  review: "bg-yellow-500",
  completed: "bg-blue-500",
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
    <div className="rounded-xl border border-border bg-background p-4 transition hover:border-primary/30">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-text">
            {name}
          </h3>

          <p className="mt-1 truncate text-sm text-muted">
            {description || subtitle}
          </p>
        </div>

        <span className="shrink-0 text-sm font-medium text-text">
          {progress}%
        </span>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-hover">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span
          className={cn(
            "h-2.5 w-2.5 rounded-full",
            statusColors[normalizedStatus]
          )}
        />

        <span className="text-sm capitalize text-muted">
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
