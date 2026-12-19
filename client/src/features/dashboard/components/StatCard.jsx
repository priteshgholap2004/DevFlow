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
        "min-w-0 rounded-xl border border-border bg-card p-4 shadow-card sm:p-5"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium leading-4 text-muted sm:text-sm">
            {title}
          </p>

          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-text tabular-nums sm:text-3xl">
            {value}
          </h2>
        </div>

        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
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
