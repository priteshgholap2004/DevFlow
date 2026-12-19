import { CheckCircle2, FolderKanban, CheckSquare, Layers, Users } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardPanel from "../../../components/common/DashboardPanel";
import { formatDate } from "../../../lib/utils";

const activityConfig = {
  task_done: { icon: CheckCircle2, style: "bg-success/12 text-success" },
  task: { icon: CheckSquare, style: "bg-primary/12 text-primary" },
  project: { icon: FolderKanban, style: "bg-info/12 text-info" },
  workspace: { icon: Layers, style: "bg-warning/15 text-warning" },
  member: { icon: Users, style: "bg-primary/12 text-primary" },
};

function RecentActivity({ activities = [], loading = false }) {
  return (
    <DashboardPanel
      title="Recent Activity"
      description="Task updates, completions, and team activity."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading activity...</p>
      ) : activities.length === 0 ? (
        <p className="py-6 text-sm text-muted">
          No recent activity yet. Create a project or task to get started.
        </p>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => {
            const config =
              activityConfig[activity.type] || activityConfig.project;
            const Icon = config.icon;

            return (
              <div key={activity.id} className="flex items-start gap-3">
                <div className={`mt-0.5 h-fit rounded-xl p-2 ${config.style}`}>
                  <Icon size={16} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-text">
                    {activity.text}
                  </p>

                  <span className="text-xs text-muted">
                    {activity.actor ? `${activity.actor} · ` : ""}
                    {formatDate(activity.timestamp)}
                  </span>
                </div>
              </div>
            );
          })}

          <div className="pt-1 text-right">
            <Link
              to="/dashboard/activity"
              className="text-sm font-medium text-primary hover:underline"
            >
              View full timeline →
            </Link>
          </div>
        </div>
      )}
    </DashboardPanel>
  );
}

export default RecentActivity;
