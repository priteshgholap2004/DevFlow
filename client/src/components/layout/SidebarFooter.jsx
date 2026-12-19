import { NavLink } from "react-router-dom";
import { footerLinks } from "../../constants/navigation";
import { useLayout } from "../../hooks/useLayout";
import { cn } from "../../lib/utils";

function SidebarFooter() {
  const { sidebarCollapsed, closeMobileSidebar } = useLayout();

  return (
    <div
      className={cn(
        "border-t border-white/10",
        sidebarCollapsed ? "px-2 py-3" : "px-3 py-4"
      )}
    >
      {!sidebarCollapsed && (
        <p className="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
          Workspace
        </p>
      )}

      <ul className="space-y-1.5">
        {footerLinks.map((item) => {
          const Icon = item.icon;

          return (
            <li key={item.title}>
              <NavLink
                to={item.href}
                onClick={closeMobileSidebar}
                className={({ isActive }) =>
                  cn(
                    "flex h-11 items-center rounded-xl text-sm font-medium transition-all duration-150",
                    sidebarCollapsed
                      ? "justify-center px-0"
                      : "gap-3 px-3.5",
                    isActive
                      ? "bg-primary text-white shadow-glow"
                      : "text-[#9EA2BE] hover:bg-white/10 hover:text-white"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={18}
                      className={cn(
                        "shrink-0 transition-colors duration-150",
                        isActive ? "text-white" : "text-[#9EA2BE]"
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
