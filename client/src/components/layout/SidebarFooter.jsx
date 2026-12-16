import { NavLink } from "react-router-dom";
import { footerLinks } from "../../constants/navigation";
import { useLayout } from "../../hooks/useLayout";
import { cn } from "../../lib/utils";

function SidebarFooter() {
  const { sidebarCollapsed, closeMobileSidebar } = useLayout();

  return (
    <div
      className={cn(
        "border-t border-border",
        sidebarCollapsed ? "px-2 py-3" : "px-3 py-3.5"
      )}
    >
      {!sidebarCollapsed && (
        <p className="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Preferences
        </p>
      )}

      <ul className="space-y-1">
        {footerLinks.map((item) => {
          const Icon = item.icon;

          return (
            <li key={item.title}>
              <NavLink
                to={item.href}
                onClick={closeMobileSidebar}
                className={({ isActive }) =>
                  cn(
                    "flex h-10 items-center rounded-xl text-[14px] font-medium tracking-tight transition-all duration-150",
                    sidebarCollapsed
                      ? "justify-center px-0"
                      : "gap-3 px-3.5",
                    isActive
                      ? "bg-primary/12 text-primary"
                      : "text-muted hover:bg-hover hover:text-text"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={18}
                      className={cn(
                        "shrink-0 transition-colors duration-150",
                        isActive ? "text-primary" : "text-muted"
                      )}
                    />

                    {!sidebarCollapsed && <span>{item.title}</span>}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default SidebarFooter;
