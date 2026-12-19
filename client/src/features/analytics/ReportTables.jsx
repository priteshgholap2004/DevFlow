import { Link } from "react-router-dom";
import DashboardPanel from "../../components/common/DashboardPanel";
import { formatDuration } from "./formatDuration";

function ReportTables({ report }) {
    const projects = report?.projects || [];
    const workload = report?.workload || [];
    const notes = report?.notes || [];

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <DashboardPanel
                    title="Project Breakdown"
                    description="Current task counts, overdue items, and your recorded time."
                >
                    {projects.length === 0 ? (
                        <p className="py-6 text-sm text-muted">
                            No projects in this report scope.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[420px] text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border text-xs text-muted">
                                        <th className="pb-2.5 font-medium">
                                            Project
                                        </th>
                                        <th className="pb-2.5 font-medium">
                                            Status
                                        </th>
                                        <th className="pb-2.5 text-right font-medium">
                                            Done / Total
                                        </th>
                                        <th className="pb-2.5 text-right font-medium">
                                            Overdue
                                        </th>
                                        <th className="pb-2.5 text-right font-medium">
                                            Time
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {projects.map((project) => (
                                        <tr key={project._id}>
                                            <td className="py-2.5 pr-3 font-medium text-text">
                                                <Link
                                                    to={`/dashboard/projects/${project._id}`}
                                                    className="hover:text-primary hover:underline"
                                                >
                                                    {project.name}
                                                </Link>
                                            </td>
                                            <td className="py-2.5 pr-3 text-xs text-muted">
                                                {project.status}
                                            </td>
                                            <td className="py-2.5 text-right tabular-nums text-text">
                                                {project.done}/{project.tasks}
                                            </td>
                                            <td className="py-2.5 text-right tabular-nums text-danger">
                                                {project.overdue}
                                            </td>
                                            <td className="py-2.5 text-right tabular-nums text-muted">
                                                {formatDuration(project.timeMs)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </DashboardPanel>

                <DashboardPanel
                    title="Team Workload"
                    description="Current open, completed, and overdue tasks per assignee."
                >
                    {workload.length === 0 ? (
                        <p className="py-6 text-sm text-muted">
                            No tasks in this report scope.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[340px] text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border text-xs text-muted">
                                        <th className="pb-2.5 font-medium">
                                            Assignee
                                        </th>
                                        <th className="pb-2.5 text-right font-medium">
                                            Open
                                        </th>
                                        <th className="pb-2.5 text-right font-medium">
                                            Done
                                        </th>
                                        <th className="pb-2.5 text-right font-medium">
                                            Overdue
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {workload.map((row) => (
                                        <tr
                                            key={row.assigneeId || "unassigned"}
                                        >
                                            <td className="py-2.5 pr-3 font-medium text-text">
                                                {row.name}
                                            </td>
                                            <td className="py-2.5 text-right tabular-nums text-text">
                                                {row.open}
                                            </td>
                                            <td className="py-2.5 text-right tabular-nums text-success">
                                                {row.done}
                                            </td>
                                            <td className="py-2.5 text-right tabular-nums text-danger">
                                                {row.overdue}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </DashboardPanel>
            </div>

            {notes.length > 0 && (
                <DashboardPanel
                    title="Reporting Notes"
                    description="Data scope and historical accuracy disclosures."
                >
                    <ul className="list-disc space-y-1.5 pl-5 text-xs text-muted">
                        {notes.map((note) => (
                            <li key={note}>{note}</li>
                        ))}
                    </ul>
                </DashboardPanel>
            )}
        </div>
    );
}

export default ReportTables;
