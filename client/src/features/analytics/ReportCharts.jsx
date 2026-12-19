import DashboardPanel from "../../components/common/DashboardPanel";

function DailyTrendChart({ trends = [] }) {
    const maxVal = Math.max(
        1,
        ...trends.map((d) => Math.max(d.created, d.completed, d.reopened))
    );

    return (
        <DashboardPanel
            title="Completion Trends"
            description="Daily created, completed, and reopened tasks (UTC)."
        >
            {trends.length === 0 ? (
                <p className="py-6 text-sm text-muted">
                    No trend data for the selected range.
                </p>
            ) : (
                <div className="space-y-4">
                    <div className="overflow-x-auto pb-1">
                        <div
                            className="flex h-44 min-w-[320px] items-end gap-1.5 pt-2"
                            aria-hidden="true"
                        >
                            {trends.map((day) => {
                                const createdPct = Math.round(
                                    (day.created / maxVal) * 100
                                );
                                const completedPct = Math.round(
                                    (day.completed / maxVal) * 100
                                );
                                const reopenedPct = Math.round(
                                    (day.reopened / maxVal) * 100
                                );
                                return (
                                    <div
                                        key={day.date}
                                        className="flex flex-1 min-w-[10px] flex-col items-center gap-1"
                                        title={`${day.date} — Created: ${day.created}, Completed: ${day.completed}, Reopened: ${day.reopened}`}
                                    >
                                        <div className="flex h-36 w-full items-end justify-center gap-0.5">
                                            <div
                                                className="w-1.5 rounded-t bg-info/70"
                                                style={{
                                                    height: `${Math.max(createdPct, day.created > 0 ? 6 : 2)}%`,
                                                }}
                                            />
                                            <div
                                                className="w-1.5 rounded-t bg-success"
                                                style={{
                                                    height: `${Math.max(completedPct, day.completed > 0 ? 6 : 2)}%`,
                                                }}
                                            />
                                            <div
                                                className="w-1.5 rounded-t bg-warning"
                                                style={{
                                                    height: `${Math.max(reopenedPct, day.reopened > 0 ? 6 : 2)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                        <span>{trends[0]?.date}</span>
                        <div className="flex flex-wrap items-center gap-4">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-info/70" />
                                Created
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-success" />
                                Completed
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-warning" />
                                Reopened
                            </span>
                        </div>
                        <span>{trends[trends.length - 1]?.date}</span>
                    </div>

                    <table className="sr-only">
                        <caption>Daily task completion trends</caption>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Created</th>
                                <th>Completed</th>
                                <th>Reopened</th>
                            </tr>
                        </thead>
                        <tbody>
                            {trends.map((day) => (
                                <tr key={day.date}>
                                    <td>{day.date}</td>
                                    <td>{day.created}</td>
                                    <td>{day.completed}</td>
                                    <td>{day.reopened}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </DashboardPanel>
    );
}

function SprintVelocityChart({ velocity = [] }) {
    const maxPts = Math.max(
        1,
        ...velocity.map((s) =>
            Math.max(s.committedPoints ?? 0, s.completedPoints ?? 0)
        )
    );

    return (
        <DashboardPanel
            title="Sprint Velocity"
            description="Saved committed vs. completed story points for completed sprints."
        >
            {velocity.length === 0 ? (
                <p className="py-6 text-sm text-muted">
                    No completed sprints with saved totals in this date range.
                </p>
            ) : (
                <div className="space-y-4">
                    <div className="space-y-3">
                        {velocity.map((sprint) => {
                            const committed = sprint.committedPoints ?? 0;
                            const completed = sprint.completedPoints ?? 0;
                            const committedPct = Math.round(
                                (committed / maxPts) * 100
                            );
                            const completedPct = Math.round(
                                (completed / maxPts) * 100
                            );
                            return (
                                <div key={sprint._id} className="space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                        <span className="font-medium text-text">
                                            {sprint.name}
                                            {sprint.project && (
                                                <span className="ml-1.5 text-xs text-muted">
                                                    · {sprint.project}
                                                </span>
                                            )}
                                        </span>
                                        <span className="text-xs text-muted tabular-nums">
                                            {completed}/{committed} pts ·{" "}
                                            {sprint.completedTasks ?? 0}/
                                            {sprint.assignedTasks ?? 0} tasks
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="h-2 overflow-hidden rounded-full bg-hover">
                                            <div
                                                className="h-full rounded-full bg-primary/45"
                                                style={{ width: `${committedPct}%` }}
                                            />
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-hover">
                                            <div
                                                className="h-full rounded-full bg-success"
                                                style={{ width: `${completedPct}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-primary/45" />
                            Committed points
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-sm bg-success" />
                            Completed points
                        </span>
                    </div>
                </div>
            )}
        </DashboardPanel>
    );
}

function SprintBurndownChart({ burndown }) {
    const points = burndown?.points || [];
    const maxPts = Math.max(1, ...points.map((p) => p.remaining));

    return (
        <DashboardPanel
            title="Sprint Burndown"
            description={
                burndown
                    ? `${burndown.name}${burndown.project ? ` · ${burndown.project}` : ""}`
                    : "Remaining story points over recorded sprint days."
            }
        >
            {!burndown ? (
                <p className="py-6 text-sm text-muted">
                    No active or completed sprint in this report scope.
                </p>
            ) : points.length === 0 ? (
                <p className="py-6 text-sm text-muted">
                    {burndown.reason ||
                        "No recorded burndown data for this sprint."}
                </p>
            ) : (
                <div className="space-y-4">
                    <div
                        className="flex h-40 items-end gap-2 pt-2"
                        aria-hidden="true"
                    >
                        {points.map((point) => {
                            const pct = Math.round(
                                (point.remaining / maxPts) * 100
                            );
                            return (
                                <div
                                    key={point.date}
                                    className="flex flex-1 flex-col items-center gap-1.5"
                                    title={`${point.date}: ${point.remaining} pts remaining`}
                                >
                                    <span className="text-[11px] font-medium text-muted tabular-nums">
                                        {point.remaining}
                                    </span>
                                    <div className="flex h-28 w-full items-end justify-center">
                                        <div
                                            className="w-full max-w-[28px] rounded-t-md bg-primary transition-all"
                                            style={{
                                                height: `${Math.max(pct, point.remaining > 0 ? 8 : 3)}%`,
                                            }}
                                        />
                                    </div>
                                    <span className="text-[10px] text-muted tabular-nums">
                                        {point.date.slice(5)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    <table className="sr-only">
                        <caption>Sprint burndown remaining points</caption>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Remaining Points</th>
                            </tr>
                        </thead>
                        <tbody>
                            {points.map((point) => (
                                <tr key={point.date}>
                                    <td>{point.date}</td>
                                    <td>{point.remaining}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </DashboardPanel>
    );
}

function ReportCharts({ report }) {
    return (
        <div className="space-y-5">
            <DailyTrendChart trends={report?.trends || []} />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <SprintVelocityChart velocity={report?.velocity || []} />
                <SprintBurndownChart burndown={report?.burndown || null} />
            </div>
        </div>
    );
}

export default ReportCharts;
