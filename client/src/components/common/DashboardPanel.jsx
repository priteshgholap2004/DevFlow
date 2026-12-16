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
        "rounded-2xl border border-border bg-card shadow-card transition-colors",
        className
      )}
    >
      {(title || description) && (
        <div className="border-b border-border px-5 py-4 sm:px-6 sm:py-5">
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

      <div className="p-5 sm:p-6">
        {children}
      </div>
    </section>
  );
}

export default DashboardPanel;
