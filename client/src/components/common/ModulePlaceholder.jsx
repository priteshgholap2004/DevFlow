import { Link } from "react-router-dom";
import DashboardPanel from "./DashboardPanel";

function ModulePlaceholder({ title, description, phase, icon: Icon }) {
    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-text">{title}</h1>
                <p className="mt-2 text-muted">{description}</p>
            </div>

            <DashboardPanel>
                <div className="flex flex-col items-center justify-center py-12 text-center">
                    {Icon && (
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Icon size={28} />
                        </div>
                    )}
                    <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                        {phase}
                    </span>
                    <h2 className="mt-4 text-xl font-semibold text-text">
                        {title} Module Coming Soon
                    </h2>
                    <p className="mt-2 max-w-md text-sm text-muted">
                        This section is planned in the DevFlow roadmap and will connect to live backend data once implemented.
                    </p>
                    <Link
                        to="/dashboard/projects"
                        className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover"
                    >
                        Go to Projects
                    </Link>
                </div>
            </DashboardPanel>
        </div>
    );
}

export default ModulePlaceholder;
