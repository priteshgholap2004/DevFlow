import { NavLink } from "react-router-dom";
import { sidebarLinks } from "../../constants/navigation";
import { useLayout } from "../../hooks/useLayout";
import { cn } from "../../lib/utils";

function SidebarNav() {
  const { sidebarCollapsed, closeMobileSidebar } = useLayout();

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4">
      {!sidebarCollapsed && (
        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Workspace
        </p>
      )}

      <ul className="space-y-1">
        {sidebarLinks.map((item) => {
          const Icon = item.icon;

          return (
            <li key={item.title}>
              <NavLink
                to={item.href}
                end={item.href === "/dashboard"}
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
    </nav>
  );
}

export default SidebarNav;
