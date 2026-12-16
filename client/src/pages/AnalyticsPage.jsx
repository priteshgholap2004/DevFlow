import { useEffect, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    FolderKanban,
    TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import DashboardPanel from "../components/common/DashboardPanel";
import StatCard from "../features/dashboard/components/StatCard";
import { getAnalytics } from "../api/analyticsApi";
import { useWorkspace } from "../hooks/useWorkspace";

function BreakdownRow({ label, count, total, colorClass }) {
    const pct = total === 0 ? 0 : Math.round((count / total) * 100);
    return (
        <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
                <span className="text-text">{label}</span>
                <span className="text-muted">
                    {count} ({pct}%)
                </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-hover">
                <div
                    className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

function AnalyticsPage() {
    const { activeWorkspace } = useWorkspace();
    const activeWorkspaceId = activeWorkspace?._id;
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let ignore = false;

        const loadAnalytics = async () => {
            try {
                const response = await getAnalytics(activeWorkspaceId);
                if (!ignore) {
                    setAnalytics(response.data.data);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                            "Failed to load analytics."
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadAnalytics();

        return () => {
            ignore = true;
        };
    }, [activeWorkspaceId]);

    const summary = analytics?.summary;
    const velocity = analytics?.velocity || [];
    const maxVelocity = Math.max(
        1,
        ...velocity.map((d) => Math.max(d.created, d.completed))
    );

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-text">Analytics</h1>
                <p className="mt-2 text-muted">
                    Track completion rates, task distribution, and 7-day velocity.
                </p>
            </div>

            {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Total Projects"
                    value={loading ? "—" : summary?.totalProjects ?? 0}
                    trend={
                        loading
                            ? "..."
                            : `${summary?.activeProjects ?? 0} active`
                    }
                    icon={FolderKanban}
                />
                <StatCard
                    title="Completion Rate"
                    value={loading ? "—" : `${summary?.completionRate ?? 0}%`}
                    trend={
                        loading
                            ? "..."
                            : `${summary?.completedTasks ?? 0} of ${summary?.totalTasks ?? 0} tasks`
                    }
                    icon={TrendingUp}
                />
                <StatCard
                    title="Tasks Completed"
                    value={loading ? "—" : summary?.completedTasks ?? 0}
                    trend="Across all projects"
                    icon={CheckCircle2}
                />
                <StatCard
                    title="Overdue Tasks"
                    value={loading ? "—" : summary?.overdueTasks ?? 0}
                    trend="Incomplete past due date"
                    icon={AlertTriangle}
                />
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
                <DashboardPanel
                    title="7-Day Task Velocity"
                    description="Tasks created vs. completed over the past week."
                >
                    {loading ? (
                        <p className="py-8 text-sm text-muted">
                            Loading velocity chart...
                        </p>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex h-48 items-end justify-between gap-3 pt-4">
                                {velocity.map((day) => {
                                    const createdHeight = Math.round(
                                        (day.created / maxVelocity) * 100
                                    );
                                    const completedHeight = Math.round(
                                        (day.completed / maxVelocity) * 100
                                    );

                                    return (
                                        <div
                                            key={day.date}
                                            className="flex flex-1 flex-col items-center gap-2"
                                        >
                                            <div className="flex h-36 w-full items-end justify-center gap-1.5">
                                                <div
                                                    className="w-3 rounded-t-md bg-primary/50 transition-all"
                                                    style={{
                                                        height: `${Math.max(createdHeight, day.created > 0 ? 8 : 3)}%`,
                                                    }}
                                                    title={`Created: ${day.created}`}
                                                />
                                                <div
                                                    className="w-3 rounded-t-md bg-emerald-500 transition-all"
                                                    style={{
                                                        height: `${Math.max(completedHeight, day.completed > 0 ? 8 : 3)}%`,
                                                    }}
                                                    title={`Completed: ${day.completed}`}
                                                />
                                            </div>
                                            <span className="text-xs text-muted">
                                                {day.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-center gap-6 text-xs text-muted">
                                <span className="inline-flex items-center gap-2">
                                    <span className="h-2.5 w-2.5 rounded-sm bg-primary/50" />
                                    Created
                                </span>
                                <span className="inline-flex items-center gap-2">
                                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                                    Completed
                                </span>
                            </div>
                        </div>
                    )}
                </DashboardPanel>

                <DashboardPanel
                    title="Task Status Breakdown"
                    description="Distribution across workflow stages."
                >
                    {loading ? (
                        <p className="py-8 text-sm text-muted">Loading...</p>
                    ) : (
                        <div className="space-y-4">
                            <BreakdownRow
                                label="Todo"
                                count={analytics?.taskStatusBreakdown?.Todo ?? 0}
                                total={summary?.totalTasks ?? 0}
                                colorClass="bg-slate-400"
                            />
                            <BreakdownRow
                                label="In Progress"
                                count={
                                    analytics?.taskStatusBreakdown?.[
                                        "In Progress"
                                    ] ?? 0
                                }
                                total={summary?.totalTasks ?? 0}
                                colorClass="bg-primary"
                            />
                            <BreakdownRow
                                label="Review"
                                count={
                                    analytics?.taskStatusBreakdown?.Review ?? 0
                                }
                                total={summary?.totalTasks ?? 0}
                                colorClass="bg-yellow-500"
                            />
                            <BreakdownRow
                                label="Done"
                                count={analytics?.taskStatusBreakdown?.Done ?? 0}
                                total={summary?.totalTasks ?? 0}
                                colorClass="bg-emerald-500"
                            />
                        </div>
                    )}
                </DashboardPanel>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
                <DashboardPanel
                    title="Project & Priority Mix"
                    description="Projects by status and tasks by priority."
                >
                    {loading ? (
                        <p className="py-6 text-sm text-muted">Loading...</p>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2">
                            <div className="space-y-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                    Project Status
                                </p>
                                <BreakdownRow
                                    label="Active"
                                    count={
                                        analytics?.projectStatusBreakdown
                                            ?.Active ?? 0
                                    }
                                    total={summary?.totalProjects ?? 0}
                                    colorClass="bg-emerald-500"
                                />
                                <BreakdownRow
                                    label="Review"
                                    count={
                                        analytics?.projectStatusBreakdown
                                            ?.Review ?? 0
                                    }
                                    total={summary?.totalProjects ?? 0}
                                    colorClass="bg-yellow-500"
                                />
                                <BreakdownRow
                                    label="Completed"
                                    count={
                                        analytics?.projectStatusBreakdown
                                            ?.Completed ?? 0
                                    }
                                    total={summary?.totalProjects ?? 0}
                                    colorClass="bg-primary"
                                />
                            </div>

                            <div className="space-y-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                    Task Priority
                                </p>
                                <BreakdownRow
                                    label="High"
                                    count={
                                        analytics?.taskPriorityBreakdown
                                            ?.high ?? 0
                                    }
                                    total={summary?.totalTasks ?? 0}
                                    colorClass="bg-red-500"
                                />
                                <BreakdownRow
                                    label="Medium"
                                    count={
                                        analytics?.taskPriorityBreakdown
                                            ?.medium ?? 0
                                    }
                                    total={summary?.totalTasks ?? 0}
                                    colorClass="bg-yellow-500"
                                />
                                <BreakdownRow
                                    label="Low"
                                    count={
                                        analytics?.taskPriorityBreakdown?.low ??
                                        0
                                    }
                                    total={summary?.totalTasks ?? 0}
                                    colorClass="bg-emerald-500"
                                />
                            </div>
                        </div>
                    )}
                </DashboardPanel>

                <DashboardPanel
                    title="Project Progress Leaderboard"
                    description="Top projects ranked by task completion percentage."
                >
                    {loading ? (
                        <p className="py-6 text-sm text-muted">Loading...</p>
                    ) : !analytics?.projectProgress?.length ? (
                        <p className="py-6 text-sm text-muted">
                            No projects available yet.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {analytics.projectProgress.map((project) => (
                                <Link
                                    key={project._id}
                                    to={`/dashboard/projects/${project._id}`}
                                    className="block rounded-2xl border border-border bg-elevated/50 p-3.5 transition hover:border-primary/40 hover:bg-surface"
                                >
                                    <div className="mb-2 flex items-center justify-between text-sm">
                                        <span className="font-medium text-text">
                                            {project.name}
                                        </span>
                                        <span className="text-muted">
                                            {project.progress}% ·{" "}
                                            {project.tasks} tasks
                                        </span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-hover">
                                        <div
                                            className="h-full rounded-full bg-primary"
                                            style={{
                                                width: `${project.progress}%`,
                                            }}
                                        />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </DashboardPanel>
            </section>
        </div>
    );
}

export default AnalyticsPage;
