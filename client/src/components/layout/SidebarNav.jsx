import { NavLink } from "react-router-dom";
import { navigationGroups } from "../../constants/navigation";
import { cn } from "../../lib/utils";

export default function SidebarNav({ compact = false, onNavigate }) {
    return (
        <nav aria-label="Workspace navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
            {navigationGroups.map(({ label, links }) => (
                <div key={label}>
                    {!compact && <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>}
                    <ul className="space-y-0.5">
                        {links.map(({ title, icon: Icon, href }) => (
                            <li key={href}>
                                <NavLink
                                    to={href}
                                    end={href === "/dashboard"}
                                    onClick={onNavigate}
                                    aria-label={title}
                                    title={compact ? title : undefined}
                                    className={({ isActive }) => cn(
                                        "flex h-10 items-center gap-2.5 rounded-lg text-sm font-medium",
                                        compact ? "justify-center" : "px-2.5",
                                        isActive ? "bg-primary/10 font-semibold text-primary" : "text-muted hover:bg-elevated hover:text-text",
                                    )}
                                >
                                    <Icon size={17} className="shrink-0" aria-hidden="true" />
                                    {!compact && title}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </nav>
    );
}
