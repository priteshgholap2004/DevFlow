import {
  FolderKanban,
  CheckSquare,
  CircleCheck,
  Award,
} from "lucide-react";

import StatCard from "../components/StatCard";

function StatsGrid({ stats, loading }) {
  const activeProjects = loading ? "—" : stats?.activeProjects ?? 0;
  const totalProjects = loading ? "..." : `${stats?.totalProjects ?? 0} total projects`;

  const tasksDue = loading ? "—" : stats?.tasksDue ?? 0;
  const highPriorityTrend = loading
    ? "..."
    : `${stats?.highPriorityPending ?? 0} high priority`;

  const completedTasks = loading ? "—" : stats?.completedTasks ?? 0;
  const totalTasksTrend = loading
    ? "..."
    : `${stats?.totalTasks ?? 0} total tasks`;

  const completedProjects = loading ? "—" : stats?.completedProjects ?? 0;

  return (
    <section
      className="
      grid
      gap-6
      sm:grid-cols-2
      xl:grid-cols-4
    "
    >
      <StatCard
        title="Active Projects"
        value={activeProjects}
        trend={totalProjects}
        icon={FolderKanban}
      />

      <StatCard
        title="Tasks Pending"
        value={tasksDue}
        trend={highPriorityTrend}
        icon={CheckSquare}
      />

      <StatCard
        title="Completed Tasks"
        value={completedTasks}
        trend={totalTasksTrend}
        icon={CircleCheck}
      />

      <StatCard
        title="Completed Projects"
        value={completedProjects}
        trend="Workspace milestones"
        icon={Award}
      />
    </section>
  );
}

export default StatsGrid;
