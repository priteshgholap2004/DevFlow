import TaskVelocityChart from "../../../components/common/TaskVelocityChart";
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


  return (
    <DashboardPanel
      title="Productivity Overview"
      description="Weekly task completion, status distribution, and overall project progress."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading productivity metrics...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr_1fr]">
          <div className="min-w-0 rounded-lg border border-border bg-background p-3.5 sm:p-4">
            <h3 className="mb-3 text-sm font-semibold text-text">Weekly Task Completion</h3>
            <TaskVelocityChart days={velocity} />
          </div>

          {/* Task Status Distribution */}
          <div className="rounded-lg border border-border bg-background p-4">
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
          <div className="flex flex-col justify-between rounded-lg border border-border bg-background p-4">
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
