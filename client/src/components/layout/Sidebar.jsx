import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";
import { useLayout } from "../../hooks/useLayout";
import Modal from "../ui/Modal";
import SidebarLogo from "./SidebarLogo";
import SidebarNav from "./SidebarNav";

export default function Sidebar() {
    const { sidebarCollapsed, mobileSidebarOpen, closeMobileSidebar } = useLayout();

    useEffect(() => {
        if (!mobileSidebarOpen) return;
        const breakpoint = window.matchMedia("(min-width: 768px)");
        const closeOnDesktop = (event) => {
            if (event.matches) closeMobileSidebar();
        };
        breakpoint.addEventListener("change", closeOnDesktop);
        return () => breakpoint.removeEventListener("change", closeOnDesktop);
    }, [mobileSidebarOpen, closeMobileSidebar]);

    return (
        <>
            <aside className={cn("hidden shrink-0 flex-col border-r border-border bg-sidebar md:flex", sidebarCollapsed ? "w-[72px]" : "w-[248px]")}>
                <SidebarLogo compact={sidebarCollapsed} />
                <SidebarNav compact={sidebarCollapsed} />
            </aside>
            <Modal open={mobileSidebarOpen} onClose={closeMobileSidebar} label="Navigation" placement="side">
                <div className="flex justify-end px-3 pt-2">
                    <button type="button" aria-label="Close menu" onClick={closeMobileSidebar} className="icon-button">
                        <X size={19} aria-hidden="true" />
                    </button>
                </div>
                <SidebarLogo onNavigate={closeMobileSidebar} />
                <SidebarNav onNavigate={closeMobileSidebar} />
            </Modal>
        </>
    );
}
