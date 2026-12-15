import {
  CheckCircle2,
  FolderKanban,
  CheckSquare,
  Layers,
  Users,
} from "lucide-react";
import DashboardPanel from "../../../components/common/DashboardPanel";
import { formatDate } from "../../../lib/utils";

const activityIcons = {
  task_done: CheckCircle2,
  task: CheckSquare,
  project: FolderKanban,
  workspace: Layers,
  member: Users,
};

function RecentActivity({ activities = [], loading = false }) {
  return (
    <DashboardPanel
      title="Recent Activity"
      description="Latest updates from your workspace."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading activity...</p>
      ) : activities.length === 0 ? (
        <p className="py-6 text-sm text-muted">
          No recent activity yet. Create a project or task to get started.
        </p>
      ) : (
        <div className="space-y-5">
          {activities.map((activity) => {
            const Icon = activityIcons[activity.type] || FolderKanban;

            return (
              <div key={activity.id} className="flex gap-3">
                <div className="mt-1 h-fit rounded-lg bg-primary/10 p-2">
                  <Icon size={18} className="text-primary" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-medium text-text">
                    {activity.text}
                  </p>

                  <span className="text-xs text-muted">
                    {formatDate(activity.timestamp)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardPanel>
  );
}

export default RecentActivity;
