import { ChevronDown, FolderKanban } from "lucide-react";
import { useWorkspace } from "../../hooks/useWorkspace";
import { cn } from "../../lib/utils";
import Brand from "./Brand";

export default function SidebarLogo({ compact = false, onNavigate }) {
    const { workspaces, activeWorkspace, selectWorkspace } = useWorkspace();

    return (
        <div className={cn("border-b border-border p-4", compact && "grid justify-items-center px-2")}>
            <Brand to="/dashboard" compact={compact} onClick={onNavigate} />
            {!compact && (
                <div className="relative mt-4">
                    <FolderKanban size={16} aria-hidden="true" className="pointer-events-none absolute left-2.5 top-2.5 text-muted" />
                    <select
                        aria-label="Current workspace"
                        className="field w-full appearance-none truncate py-2 pl-8 pr-8 font-medium"
                        value={activeWorkspace?._id ?? ""}
                        onChange={(event) => selectWorkspace(event.target.value)}
                    >
                        {!workspaces.length && <option value="">Personal scope</option>}
                        {workspaces.map(({ _id, name, archivedAt }) => <option key={_id} value={_id}>{name}{archivedAt ? " (archived)" : ""}</option>)}
                    </select>
                    <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2.5 top-2.5 text-muted" />
                </div>
            )}
        </div>
    );
}
