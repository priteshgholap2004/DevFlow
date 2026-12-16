import { X } from "lucide-react";

import { cn } from "../../lib/utils";
import { useLayout } from "../../hooks/useLayout";

import SidebarLogo from "./SidebarLogo";
import SidebarNav from "./SidebarNav";
import SidebarFooter from "./SidebarFooter";

function SidebarContent() {
  return (
    <>
      <SidebarLogo />
      <SidebarNav />
      <SidebarFooter />
    </>
  );
}

function Sidebar() {
  const {
    sidebarCollapsed,
    mobileSidebarOpen,
    closeMobileSidebar,
  } = useLayout();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex shrink-0 flex-col border-r border-border bg-surface/80 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300",
          sidebarCollapsed ? "w-20" : "w-[272px]"
        )}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col border-r border-border bg-surface/95 backdrop-blur-2xl backdrop-saturate-150 transition-transform duration-300 md:hidden",
          mobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Menu
          </span>
          <button
            type="button"
            onClick={closeMobileSidebar}
            className="rounded-full p-2 text-muted transition hover:bg-hover hover:text-text"
            aria-label="Close Menu"
          >
            <X size={18} />
          </button>
        </div>

        <SidebarContent />
      </aside>
    </>
  );
}

export default Sidebar;
