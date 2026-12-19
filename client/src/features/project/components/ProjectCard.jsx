import { CalendarDays, ListChecks, Pencil, Trash2, Users } from "lucide-react";
import { Link } from "react-router-dom";
import ActionMenu from "../../../components/ui/ActionMenu";
import { cn, formatDueDate } from "../../../lib/utils";

const statusStyles = {
  Active: "bg-success/12 text-success",
  Review: "bg-warning/15 text-warning",
  Completed: "bg-info/12 text-info",
};

function ProjectCard({
  project,
  onEdit,
  onDelete,
}) {
  const {
    _id,
    name,
    description,
    progress,
    status,
    dueDate,
    tasks,
    members,
  } = project;

  return (
    <article className="relative flex min-w-0 flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/40 sm:p-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-tight tracking-tight text-text">
            <Link to={`/dashboard/projects/${_id}`} className="rounded-sm hover:text-primary after:absolute after:inset-0 after:rounded-xl">
              {name}
            </Link>
          </h3>

          <p className="mt-1 line-clamp-2 text-xs text-muted sm:text-sm">
            {description}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              statusStyles[status]
            )}
          >
            {project.archivedAt ? "Archived" : status}
          </span>

          {(onEdit || onDelete) && <div className="relative z-10"><ActionMenu
            items={[
              onEdit && {
                label: "Edit",
                icon: <Pencil size={15} />,
                onClick: () => onEdit?.(project),
              },
              onDelete && {
                label: "Delete",
                icon: <Trash2 size={15} />,
                onClick: () => onDelete?.(project),
              },
            ].filter(Boolean)}
          /></div>}
        </div>
      </div>

      {/* Progress */}
      {(project.category || project.tags?.length > 0) && <p className="mt-3 text-xs text-muted">{[project.category, ...(project.tags ?? [])].filter(Boolean).join(" · ")}</p>}
      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs sm:text-sm">
          <span className="text-muted">Progress</span>

          <span className="font-semibold text-text tabular-nums">
            {progress}%
          </span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-hover" role="progressbar" aria-label="Project progress" aria-valuenow={progress}>
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><ListChecks size={15} aria-hidden="true" />{tasks} tasks</span>
        <span className="inline-flex items-center gap-1"><Users size={15} aria-hidden="true" />{members} members</span>
        <span className="inline-flex items-center gap-1"><CalendarDays size={15} aria-hidden="true" />Due {formatDueDate(dueDate)}</span>
      </div>
    </article>
  );
}

export default ProjectCard;
