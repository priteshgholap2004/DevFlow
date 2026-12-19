import {
  FolderKanban,
  Activity,
  CheckCircle2,
  Clock,
} from "lucide-react";

import StatCard from "../components/StatCard";

function StatsGrid({ stats, loading }) {
  const totalProjects = loading ? "—" : stats?.totalProjects ?? 0;
  const activeProjects = loading ? "—" : stats?.activeProjects ?? 0;
  const completedTasks = loading ? "—" : stats?.completedTasks ?? 0;
  const upcomingDeadlines = loading ? "—" : stats?.upcomingDeadlines ?? 0;
  const overdueTasks = stats?.overdueTasks ?? 0;

  return (
    <section className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
      <StatCard
        title="Total Projects"
        value={totalProjects}
        trend={loading ? "..." : `${stats?.completedProjects ?? 0} completed`}
        icon={FolderKanban}
        tone="primary"
      />

      <StatCard
        title="Active Projects"
        value={activeProjects}
        trend={loading ? "..." : "Currently in progress"}
        icon={Activity}
        tone="info"
      />

      <StatCard
        title="Completed Tasks"
        value={completedTasks}
        trend={loading ? "..." : `of ${stats?.totalTasks ?? 0} total tasks`}
        icon={CheckCircle2}
        tone="success"
      />

      <StatCard
        title="Upcoming Deadlines"
        value={upcomingDeadlines}
        trend={
          loading
            ? "..."
            : overdueTasks > 0
              ? `${overdueTasks} overdue task${overdueTasks === 1 ? "" : "s"}`
              : "Due in the next 7 days"
        }
        icon={Clock}
        tone={overdueTasks > 0 ? "danger" : "warning"}
        trendDanger={overdueTasks > 0}
      />
    </section>
  );
}

export default StatsGrid;
