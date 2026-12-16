import { Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ActionMenu from "../../../components/ui/ActionMenu";
import { cn, formatDate } from "../../../lib/utils";

const statusStyles = {
  Active: "bg-success/12 text-success",
  Review: "bg-warning/15 text-warning",
  Completed: "bg-primary/12 text-primary",
};

function ProjectCard({
  project,
  onEdit,
  onDelete,
}) {
  const navigate = useNavigate();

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
    <article
      onClick={() => navigate(`/dashboard/projects/${_id}`)}
      className="flex cursor-pointer flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 sm:p-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold tracking-tight text-text sm:text-lg">
            {name}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs text-muted sm:text-sm">
            {description}
          </p>
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              statusStyles[status]
            )}
          >
            {status}
          </span>

          <ActionMenu
            items={[
              {
                label: "Edit",
                icon: <Pencil size={15} />,
                onClick: () => onEdit?.(project),
              },
              {
                label: "Delete",
                icon: <Trash2 size={15} />,
                onClick: () => onDelete?.(project),
              },
            ]}
          />
        </div>
      </div>

      {/* Progress */}
      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs sm:text-sm">
          <span className="text-muted">Progress</span>

          <span className="font-semibold text-text tabular-nums">
            {progress}%
          </span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-hover">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
        <div className="flex -space-x-2">
          {Array.from({ length: Math.min(members || 0, 4) }).map((_, index) => (
            <div
              key={index}
              className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-primary text-[11px] font-semibold text-white"
            >
              {index + 1}
            </div>
          ))}
        </div>

        <div className="text-right">
          <p className="text-xs font-semibold text-text tabular-nums sm:text-sm">
            {tasks} Tasks
          </p>

          <p className="text-xs text-muted tabular-nums">
            Due {formatDate(dueDate)}
          </p>
        </div>
      </div>
    </article>
  );
}

export default ProjectCard;
