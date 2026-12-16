function DashboardHeader({ name }) {
  return (
    <div className="mb-2">
      <p className="text-xs font-medium uppercase tracking-wider text-muted">
        Overview
      </p>

      <h1 className="mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl lg:text-4xl">
        Good Morning, {name}
      </h1>

      <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
        Here is a crisp snapshot of your active projects, upcoming tasks, and team activity.
      </p>
    </div>
  );
}

export default DashboardHeader;
