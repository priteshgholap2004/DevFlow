import { Link } from "react-router-dom";
import DashboardPanel from "../../../components/common/DashboardPanel";
import ProjectItem from "./ProjectItem";

function ProjectsOverview({ projects = [], loading = false }) {
  return (
    <DashboardPanel
      title="Projects Overview"
      description="Track project progress at a glance."
    >
      {loading ? (
        <p className="py-6 text-sm text-muted">Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-muted">No projects created yet.</p>
          <Link
            to="/dashboard/projects"
            className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
          >
            Create your first project
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => (
            <ProjectItem key={project._id} {...project} />
          ))}
          <div className="pt-2 text-right">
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
