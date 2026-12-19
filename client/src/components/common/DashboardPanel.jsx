import { cn } from "../../lib/utils";

function DashboardPanel({
  title,
  description,
  children,
  className = "",
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-xl border border-border bg-card shadow-card",
        className
      )}
    >
      {(title || description) && (
        <div className="border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
          {title && (
            <h2 className="text-base font-semibold tracking-tight text-text sm:text-lg">
              {title}
            </h2>
          )}

          {description && (
            <p className="mt-0.5 text-xs text-muted sm:text-sm">
              {description}
            </p>
          )}
        </div>
      )}

      <div className="p-4 sm:p-5">
        {children}
      </div>
    </section>
  );
}

export default DashboardPanel;
