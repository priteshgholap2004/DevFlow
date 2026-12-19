import { Link } from "react-router-dom";
import DashboardPanel from "../../../components/common/DashboardPanel";
import ProjectItem from "./ProjectItem";

function ProjectsOverview({ projects = [], loading = false, canCreate = true }) {
  return (
    <DashboardPanel
      title="My Projects"
      description="Track progress, team members, and upcoming due dates."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-muted">No projects created yet.</p>
          {canCreate && <Link
            to="/dashboard/projects?create=true"
            className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
          >
            Create your first project
          </Link>}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <ProjectItem key={project._id} {...project} />
            ))}
          </div>
          <div className="pt-1 text-right">
            <Link
              to="/dashboard/projects"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all projects →
            </Link>
          </div>
        </div>
      )}
    </DashboardPanel>
  );
}

export default ProjectsOverview;
