import { cn } from "../../../lib/utils";

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
}) {
  return (
    <div
      className={cn(
        "rounded-2xl",
        "border border-border",
        "bg-card",
        "p-5 sm:p-6",
        "shadow-card",
        "transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-primary/30"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted sm:text-sm">
            {title}
          </p>

          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-text tabular-nums sm:text-3xl">
            {value}
          </h2>
        </div>

        <div
          className="
          flex h-11 w-11 shrink-0
          items-center justify-center
          rounded-2xl
          bg-primary/10
        "
        >
          <Icon
            size={20}
            className="text-primary"
          />
        </div>
      </div>

      {trend && (
        <p className="mt-3 text-xs font-medium text-muted sm:mt-4">
          {trend}
        </p>
      )}
    </div>
  );
}

export default StatCard;
