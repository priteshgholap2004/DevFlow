import PageHeader from "../components/common/PageHeader";
import { useEffect, useState } from "react";
import {
    CheckCheck,
    CheckSquare,
    FolderKanban,
    Layers,
    Users,
    Code,
    FileText,
    Flag,
    Tag,
} from "lucide-react";
import Button from "../components/ui/Button";
import DashboardPanel from "../components/common/DashboardPanel";
import { getActivities, markAllActivitiesRead } from "../api/activityApi";
import { formatDate } from "../lib/utils";

const FILTERS = [
    { key: "all", label: "All" },
    { key: "project", label: "Projects" },
    { key: "task", label: "Tasks" },
    { key: "workspace", label: "Workspaces" },
    { key: "member", label: "Members" },
    { key: "sprint", label: "Sprints" },
    { key: "document", label: "Documentation" },
    { key: "snippet", label: "Snippets" },
    { key: "release", label: "Releases" },
    { key: "github", label: "GitHub" },
];

const ENTITY_ICONS = {
    project: FolderKanban,
    task: CheckSquare,
    workspace: Layers,
    member: Users,
    sprint: Flag,
    document: FileText,
    snippet: Code,
    release: Tag,
    github: Code,
};

function ActivityPage() {
    const [activities, setActivities] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let ignore = false;

        const loadActivities = async () => {
            try {
                const response = await getActivities({
                    entityType: filter,
                    limit: 20,
                    page: 1,
                });
                if (!ignore) {
                    setActivities(response.data.data || []);
                    setUnreadCount(response.data.unreadCount || 0);
                    setHasMore(Boolean(response.data.pagination?.hasMore));
                    setPage(1);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                            "Failed to load activity feed."
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadActivities();

        return () => {
            ignore = true;
        };
    }, [filter]);

    const handleLoadMore = async () => {
        if (loadingMore || !hasMore) return;
        const nextPage = page + 1;
        try {
            setLoadingMore(true);
            const response = await getActivities({
                entityType: filter,
                limit: 20,
                page: nextPage,
            });
            setActivities((prev) => [...prev, ...(response.data.data || [])]);
            setHasMore(Boolean(response.data.pagination?.hasMore));
            setPage(nextPage);
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to load more activity."
            );
        } finally {
            setLoadingMore(false);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await markAllActivitiesRead();
            setUnreadCount(0);
            setActivities((prev) =>
                prev.map((item) => ({ ...item, isRead: true }))
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Failed to mark activities as read."
            );
        }
    };

    return (
        <div className="app-page">
            <PageHeader title="Activity" description="Recent changes across projects, tasks, and workspaces.">
                {unreadCount > 0 && (
                    <Button variant="secondary" onClick={handleMarkAllRead}>
                        <CheckCheck size={17} />
                        Mark all read ({unreadCount})
                    </Button>
                )}
            </PageHeader>

            {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border bg-elevated/70 p-1">
                {FILTERS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => setFilter(item.key)}
                        aria-pressed={filter === item.key}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                            filter === item.key
                                ? "bg-surface text-text shadow-sm"
                                : "text-muted hover:text-text"
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <DashboardPanel>
                {loading ? (
                    <p className="py-8 text-center text-sm text-muted">
                        Loading activity...
                    </p>
                ) : activities.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted">
                        No recorded events for this filter yet.
                    </p>
                ) : (
                    <div className="divide-y divide-border">
                        {activities.map((item) => {
                            const Icon =
                                ENTITY_ICONS[item.entityType] || FolderKanban;

                            return (
                                <div
                                    key={item._id}
                                    className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5 rounded-xl bg-primary/10 p-2.5 text-primary">
                                            <Icon size={18} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-text">
                                                {item.message}
                                            </p>
                                            <p className="mt-1 text-xs text-muted">
                                                {item.user?.name || "System"} ·{" "}
                                                {formatDate(item.createdAt)}
                                            </p>
                                        </div>
                                    </div>

                                    {!item.isRead && (
                                        <span
                                            className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                                            title="Unread"
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {!loading && hasMore && (
                    <div className="mt-6 flex justify-center">
                        <Button
                            variant="secondary"
                            onClick={handleLoadMore}
                            disabled={loadingMore}
                        >
                            {loadingMore ? "Loading..." : "Load More"}
                        </Button>
                    </div>
                )}
            </DashboardPanel>
        </div>
    );
}

export default ActivityPage;
