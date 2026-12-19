import { Link } from "react-router-dom";
import DashboardPanel from "../../../components/common/DashboardPanel";

function DistributionBar({ label, count, total, barColor }) {
  const pct = total === 0 ? 0 : Math.round((count / total) * 100);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-text">{label}</span>
        <span className="text-muted tabular-nums">
          {count} ({pct}%)
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-hover">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ProductivityOverview({ productivity, loading = false }) {
  const velocity = productivity?.weeklyVelocity || [];
  const distribution = productivity?.taskStatusDistribution || {};
  const overallProgress = productivity?.overallProjectProgress ?? 0;
  const completionRate = productivity?.completionRate ?? 0;

  const totalTasks =
    (distribution.Todo || 0) +
    (distribution["In Progress"] || 0) +
    (distribution.Review || 0) +
    (distribution.Done || 0);

  const maxVelocity = Math.max(
    1,
    ...velocity.map((d) => Math.max(d.created, d.completed))
  );

  return (
    <DashboardPanel
      title="Productivity Overview"
      description="Weekly task completion, status distribution, and overall project progress."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading productivity metrics...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Weekly Task Completion Chart */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-text">
                Weekly Task Completion
              </h3>
              <span className="text-xs font-medium text-muted">7 days</span>
            </div>

            <div className="flex h-36 items-end justify-between gap-2 pt-2">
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
                    className="flex flex-1 flex-col items-center gap-1.5"
                  >
                    <div className="flex h-24 w-full items-end justify-center gap-1">
                      <div
                        className="w-2.5 rounded-t bg-primary/40 transition-all"
                        style={{
                          height: `${Math.max(createdHeight, day.created > 0 ? 10 : 4)}%`,
                        }}
                        title={`Created: ${day.created}`}
                      />
                      <div
                        className="w-2.5 rounded-t bg-success transition-all"
                        style={{
                          height: `${Math.max(completedHeight, day.completed > 0 ? 10 : 4)}%`,
                        }}
                        title={`Completed: ${day.completed}`}
                      />
                    </div>
                    <span className="text-[11px] text-muted">{day.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-center gap-4 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-primary/40" />
                Created
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-success" />
                Completed
              </span>
            </div>
          </div>

          {/* Task Status Distribution */}
          <div className="rounded-2xl border border-border bg-background p-4">
            <h3 className="mb-3 text-sm font-semibold text-text">
              Task Status Distribution
            </h3>
            <div className="space-y-3">
              <DistributionBar
                label="Todo"
                count={distribution.Todo || 0}
                total={totalTasks}
                barColor="bg-info"
              />
              <DistributionBar
                label="In Progress"
                count={distribution["In Progress"] || 0}
                total={totalTasks}
                barColor="bg-primary"
              />
              <DistributionBar
                label="Review"
                count={distribution.Review || 0}
                total={totalTasks}
                barColor="bg-warning"
              />
              <DistributionBar
                label="Done"
                count={distribution.Done || 0}
                total={totalTasks}
                barColor="bg-success"
              />
            </div>
          </div>

          {/* Overall Project Progress */}
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-background p-4">
            <div>
              <h3 className="text-sm font-semibold text-text">
                Overall Project Progress
              </h3>
              <p className="mt-1 text-xs text-muted">
                Average completion across active and completed projects.
              </p>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-3xl font-bold text-text tabular-nums">
                  {overallProgress}%
                </span>
                <span className="rounded-full bg-success/12 px-2.5 py-0.5 text-xs font-semibold text-success tabular-nums">
                  {completionRate}% tasks done
                </span>
              </div>

              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-hover">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>

            <div className="mt-5 text-right">
              <Link
                to="/dashboard/analytics"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Open full analytics →
              </Link>
            </div>
          </div>
        </div>
      )}
    </DashboardPanel>
  );
}

export default ProductivityOverview;
