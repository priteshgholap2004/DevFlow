import { Plus } from "lucide-react";
import Button from "../../../components/ui/Button";

function DashboardHeader({ name, onCreateProject }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Good morning, {name}!
        </h1>

        <p className="mt-1.5 text-sm text-muted sm:text-base">
          Welcome back! Here&apos;s what&apos;s happening across your projects and tasks today.
        </p>
      </div>

      {onCreateProject && (
        <Button onClick={onCreateProject} className="self-start sm:self-auto">
          <Plus size={17} />
          Create Project
        </Button>
      )}
    </div>
  );
}

export default DashboardHeader;
