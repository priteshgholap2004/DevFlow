import { Check, ChevronDown, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLayout } from "../../hooks/useLayout";
import { useWorkspace } from "../../hooks/useWorkspace";
import { cn } from "../../lib/utils";

function SidebarLogo() {
    const navigate = useNavigate();
    const { sidebarCollapsed, closeMobileSidebar } = useLayout();
    const { workspaces, activeWorkspace, selectWorkspace } = useWorkspace();
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div
            ref={menuRef}
            className={cn(
                "relative border-b border-border transition-all duration-300",
                sidebarCollapsed ? "p-3.5" : "p-4"
            )}
        >
            <div
                className={cn(
                    "flex items-center",
                    sidebarCollapsed
                        ? "justify-center rounded-xl"
                        : "gap-3 px-2"
                )}
            >
                <button
                    type="button"
                    onClick={() => {
                        navigate("/dashboard");
                        closeMobileSidebar();
                    }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-blue-600 text-base font-bold text-white shadow-glow transition active:scale-95"
                    aria-label="Go to Dashboard"
                >
                    ◈
                </button>

                {!sidebarCollapsed && (
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-[15px] font-semibold tracking-tight text-text">
                            DevFlow
                        </h2>

                        <button
                            type="button"
                            onClick={() => setOpen((prev) => !prev)}
                            className="mt-0.5 flex max-w-full items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-text"
                        >
                            <span className="truncate">
                                {activeWorkspace?.name || "Team Workspace"}
                            </span>
                            <ChevronDown size={14} className="shrink-0" />
                        </button>
                    </div>
                )}
            </div>

            {open && !sidebarCollapsed && (
                <div className="absolute left-3 right-3 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-border bg-card/95 p-2 shadow-2xl backdrop-blur-2xl">
                    <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Workspaces
                    </p>
                    <div className="max-h-48 space-y-1 overflow-y-auto">
                        {workspaces.map((ws) => {
                            const isCurrent = ws._id === activeWorkspace?._id;
                            return (
                                <button
                                    key={ws._id}
                                    type="button"
                                    onClick={() => {
                                        selectWorkspace(ws._id);
                                        setOpen(false);
                                    }}
                                    className={cn(
                                        "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition",
                                        isCurrent
                                            ? "bg-primary/10 font-medium text-primary"
                                            : "text-text hover:bg-hover"
                                    )}
                                >
                                    <span className="truncate">{ws.name}</span>
                                    {isCurrent && (
                                        <Check
                                            size={15}
                                            className="shrink-0 text-primary"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <hr className="my-2 border-border" />

                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            closeMobileSidebar();
                            navigate("/dashboard/team");
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-primary transition hover:bg-primary/10"
                    >
                        <Users size={14} />
                        <span>Manage Workspaces & Team</span>
                    </button>
                </div>
            )}
        </div>
    );
}

export default SidebarLogo;
