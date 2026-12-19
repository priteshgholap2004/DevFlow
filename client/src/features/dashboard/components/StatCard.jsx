import { cn } from "../../../lib/utils";

const iconToneClasses = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/12 text-success",
  warning: "bg-warning/15 text-warning",
  info: "bg-info/12 text-info",
  danger: "bg-danger/12 text-danger",
};

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  tone = "primary",
  trendDanger = false,
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 sm:p-6"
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
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
            iconToneClasses[tone] || iconToneClasses.primary
          )}
        >
          <Icon size={20} />
        </div>
      </div>

      {trend && (
        <p
          className={cn(
            "mt-3 text-xs font-medium sm:mt-4",
            trendDanger ? "text-danger" : "text-muted"
          )}
        >
          {trend}
        </p>
      )}
    </div>
  );
}

export default StatCard;
