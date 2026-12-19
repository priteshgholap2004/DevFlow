import { useEffect, useState } from "react";
import DashboardHeader from "../features/dashboard/components/DashboardHeader";
import StatsGrid from "../features/dashboard/components/StatsGrid";
import TodayTasks from "../features/dashboard/components/TodayTasks";
import RecentActivity from "../features/dashboard/components/RecentActivity";
import ProjectsOverview from "../features/dashboard/components/ProjectsOverview";
import UpcomingDeadlines from "../features/dashboard/components/UpcomingDeadlines";
import ProductivityOverview from "../features/dashboard/components/ProductivityOverview";
import TeamOverview from "../features/dashboard/components/TeamOverview";
import CreateProjectModal from "../features/project/components/CreateProjectModal";
import { getDashboardSummary } from "../api/dashboardApi";
import { createProject } from "../api/projectApi";
import { useAuth } from "../hooks/useAuth";
import { useWorkspace } from "../hooks/useWorkspace";
import { canManageProjects } from "../lib/workspacePermissions";

function Dashboard() {
  const { user } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const activeWorkspaceId = activeWorkspace?._id;

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  const refreshSummary = async () => {
    const response = await getDashboardSummary(activeWorkspaceId);
    setSummary(response.data.data);
    setError("");
  };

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

  const handleCreateProject = async (projectData) => {
    await createProject({
      ...projectData,
      ...(activeWorkspaceId ? { workspace: activeWorkspaceId } : {}),
    });
    await refreshSummary();
  };

  return (
    <div className="app-page">
      <DashboardHeader
        name={user?.name}
        workspaceName={activeWorkspace?.name}
        onCreateProject={canManageProjects(activeWorkspace, user?._id)
          ? () => setIsCreateProjectOpen(true)
          : undefined}
      />

      {error && (
        <div className="rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <StatsGrid stats={summary?.stats} loading={loading} />

      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProjectsOverview
            projects={summary?.projectsOverview || []}
            canCreate={canManageProjects(activeWorkspace, user?._id)}
            loading={loading}
          />
        </div>

        <div>
          <UpcomingDeadlines
            deadlines={summary?.upcomingDeadlines || []}
            loading={loading}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodayTasks
            tasks={summary?.todayTasks || []}
            loading={loading}
          />
        </div>

        <div className="space-y-5">
          <RecentActivity
            activities={summary?.recentActivity || []}
            loading={loading}
          />
          <TeamOverview
            team={summary?.teamOverview}
            loading={loading}
          />
        </div>
      </section>

      <ProductivityOverview
        productivity={summary?.productivity}
        loading={loading}
      />

      <CreateProjectModal
        open={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onCreateProject={handleCreateProject}
        onUpdateProject={async () => {}}
        selectedProject={null}
      />
    </div>
  );
}

export default Dashboard;
