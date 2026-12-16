import { useEffect, useState } from "react";
import { CheckSquare, FolderKanban, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Modal from "../ui/Modal";
import { globalSearch } from "../../api/searchApi";
import { useWorkspace } from "../../hooks/useWorkspace";

function GlobalSearchPanel({ open, onClose }) {
    const navigate = useNavigate();
    const { activeWorkspace } = useWorkspace();
    const activeWorkspaceId = activeWorkspace?._id;
    const [query, setQuery] = useState("");
    const [results, setResults] = useState({ projects: [], tasks: [] });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            return;
        }

        let ignore = false;
        const timer = setTimeout(async () => {
            try {
                setLoading(true);
                const response = await globalSearch(trimmed, activeWorkspaceId);
                if (!ignore) {
                    setResults(response.data.data || { projects: [], tasks: [] });
                }
            } catch {
                if (!ignore) {
                    setResults({ projects: [], tasks: [] });
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }, 220);

        return () => {
            ignore = true;
            clearTimeout(timer);
        };
    }, [query, activeWorkspaceId]);

    const trimmedQuery = query.trim();
    const projects = trimmedQuery ? results.projects : [];
    const tasks = trimmedQuery ? results.tasks : [];
    const hasResults = projects.length > 0 || tasks.length > 0;

    const handleNavigate = (path) => {
        onClose();
        navigate(path);
    };

    return (
        <Modal open={open} onClose={onClose}>
            <div className="w-[92vw] max-w-xl overflow-hidden rounded-3xl border border-border bg-card/95 shadow-2xl backdrop-blur-2xl">
                <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
                    <Search size={18} className="shrink-0 text-muted" />
                    <input
                        type="text"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search projects and tasks..."
                        className="flex-1 bg-transparent text-sm text-text placeholder:text-muted outline-none"
                    />
                    <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted">
                        ESC
                    </span>
                </div>

                <div className="max-h-96 overflow-y-auto p-3">
                    {!trimmedQuery ? (
                        <p className="py-8 text-center text-sm text-muted">
                            Type to search across your projects and tasks.
                        </p>
                    ) : loading ? (
                        <p className="py-8 text-center text-sm text-muted">
                            Searching...
                        </p>
                    ) : !hasResults ? (
                        <p className="py-8 text-center text-sm text-muted">
                            No matching projects or tasks found.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {projects.length > 0 && (
                                <div>
                                    <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                        Projects
                                    </p>
                                    <div className="space-y-1">
                                        {projects.map((project) => (
                                            <button
                                                key={project._id}
                                                type="button"
                                                onClick={() =>
                                                    handleNavigate(
                                                        `/dashboard/projects/${project._id}`
                                                    )
                                                }
                                                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-hover"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <FolderKanban
                                                        size={16}
                                                        className="shrink-0 text-primary"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-text">
                                                            {project.name}
                                                        </p>
                                                        <p className="truncate text-xs text-muted">
                                                            {project.description}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="ml-3 shrink-0 text-xs text-muted">
                                                    {project.progress}%
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {tasks.length > 0 && (
                                <div>
                                    <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                        Tasks
                                    </p>
                                    <div className="space-y-1">
                                        {tasks.map((task) => (
                                            <button
                                                key={task._id}
                                                type="button"
                                                onClick={() =>
                                                    handleNavigate(
                                                        task.project?._id
                                                            ? `/dashboard/projects/${task.project._id}`
                                                            : "/dashboard/tasks"
                                                    )
                                                }
                                                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-hover"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <CheckSquare
                                                        size={16}
                                                        className="shrink-0 text-primary"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-text">
                                                            {task.title}
                                                        </p>
                                                        <p className="truncate text-xs text-muted">
                                                            {task.project?.name ||
                                                                "Task"}{" "}
                                                            · {task.status}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="ml-3 shrink-0 text-xs capitalize text-muted">
                                                    {task.priority}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
}

function GlobalSearchModal({ open, onClose }) {
    if (!open) return null;

    return <GlobalSearchPanel open={open} onClose={onClose} />;
}

export default GlobalSearchModal;
