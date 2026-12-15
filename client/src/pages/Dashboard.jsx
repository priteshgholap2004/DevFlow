import { useEffect, useState } from "react";
import DashboardHeader from "../features/dashboard/components/DashboardHeader";
import StatsGrid from "../features/dashboard/components/StatsGrid";
import TodayTasks from "../features/dashboard/components/TodayTasks";
import RecentActivity from "../features/dashboard/components/RecentActivity";
import ProjectsOverview from "../features/dashboard/components/ProjectsOverview";
import TeamOverview from "../features/dashboard/components/TeamOverview";
import { getDashboardSummary } from "../api/dashboardApi";
import { useAuth } from "../hooks/useAuth";
import { useWorkspace } from "../hooks/useWorkspace";

function Dashboard() {
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const activeWorkspaceId = activeWorkspace?._id;
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadSummary = async () => {
      try {
        const response = await getDashboardSummary(activeWorkspaceId);
        if (!ignore) {
          setSummary(response.data.data);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Failed to load dashboard data."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadSummary();

    return () => {
      ignore = true;
    };
  }, [activeWorkspaceId]);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <DashboardHeader name={user?.name || "Developer"} />

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <StatsGrid stats={summary?.stats} loading={loading} />

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodayTasks
            tasks={summary?.todayTasks || []}
            loading={loading}
          />
        </div>

        <div>
          <RecentActivity
            activities={summary?.recentActivity || []}
            loading={loading}
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProjectsOverview
            projects={summary?.projectsOverview || []}
            loading={loading}
          />
        </div>

        <div>
          <TeamOverview
            team={summary?.teamOverview}
            loading={loading}
          />
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
