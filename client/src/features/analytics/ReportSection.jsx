import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import Button from "../../components/ui/Button";
import DashboardPanel from "../../components/common/DashboardPanel";
import {
    exportAnalyticsReport,
    getAnalyticsReport,
} from "../../api/analyticsApi";
import {
    formatDuration,
    utcOffsetDays,
    utcToday,
} from "./formatDuration";
import ReportCharts from "./ReportCharts";
import ReportTables from "./ReportTables";

const PRESETS = [
    { label: "7 days", days: 6 },
    { label: "30 days", days: 29 },
    { label: "90 days", days: 89 },
];

function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function ReportSection({ workspaceId }) {
    const today = utcToday();
    const [start, setStart] = useState(() => utcOffsetDays(today, -29));
    const [end, setEnd] = useState(today);
    const [projectId, setProjectId] = useState("");
    const [sprintId, setSprintId] = useState("");

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [exporting, setExporting] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let ignore = false;

        const loadReport = async () => {
            try {
                const response = await getAnalyticsReport({
                    workspaceId,
                    start,
                    end,
                    projectId,
                    sprintId,
                });
                if (!ignore) {
                    setReport(response.data.data);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                            "Failed to load detailed analytics report."
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadReport();

        return () => {
            ignore = true;
        };
    }, [workspaceId, start, end, projectId, sprintId, reloadKey]);

    const handlePreset = (days) => {
        const nextEnd = utcToday();
        setStart(utcOffsetDays(nextEnd, -days));
        setEnd(nextEnd);
    };

    const handleExport = async (format) => {
        try {
            setExporting(format);
            setError("");
            const response = await exportAnalyticsReport(format, {
                workspaceId,
                start,
                end,
                projectId,
                sprintId,
            });
            triggerBlobDownload(
                response.data,
                `devflow-report-${start}-to-${end}.${format}`
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    `Failed to export ${format.toUpperCase()} report.`
            );
        } finally {
            setExporting("");
        }
    };

    const summary = report?.summary;
    const projectOptions = report?.projectOptions || [];
    const sprintOptions = report?.sprintOptions || [];

    return (
        <section className="space-y-5">
            <DashboardPanel
                title="Detailed Reports & Exports"
                description="Filter by UTC date range, project, and sprint. Exports match the visible permissions and filters."
            >
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            {PRESETS.map((preset) => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => handlePreset(preset.days)}
                                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-text transition hover:border-primary/40 hover:bg-hover"
                                >
                                    Last {preset.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="secondary"
                                onClick={() => handleExport("csv")}
                                disabled={Boolean(exporting) || loading}
                            >
                                <Download size={16} />
                                {exporting === "csv"
                                    ? "Exporting..."
                                    : "Export CSV"}
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => handleExport("pdf")}
                                disabled={Boolean(exporting) || loading}
                            >
                                <FileText size={16} />
                                {exporting === "pdf"
                                    ? "Exporting..."
                                    : "Export PDF"}
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="space-y-1 text-xs font-medium text-muted">
                            <span>Start Date (UTC)</span>
                            <input
                                type="date"
                                value={start}
                                max={end}
                                onChange={(e) => setStart(e.target.value)}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text outline-none focus:border-primary"
                            />
                        </label>

                        <label className="space-y-1 text-xs font-medium text-muted">
                            <span>End Date (UTC)</span>
                            <input
                                type="date"
                                value={end}
                                min={start}
                                max={today}
                                onChange={(e) => setEnd(e.target.value)}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text outline-none focus:border-primary"
                            />
                        </label>

                        <label className="space-y-1 text-xs font-medium text-muted">
                            <span>Project</span>
                            <select
                                value={projectId}
                                onChange={(e) => {
                                    setProjectId(e.target.value);
                                    setSprintId("");
                                }}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text outline-none focus:border-primary"
                            >
                                <option value="">All visible projects</option>
                                {projectOptions.map((project) => (
                                    <option
                                        key={project._id}
                                        value={project._id}
                                    >
                                        {project.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="space-y-1 text-xs font-medium text-muted">
                            <span>Burndown Sprint</span>
                            <select
                                value={sprintId}
                                onChange={(e) => setSprintId(e.target.value)}
                                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text outline-none focus:border-primary"
                            >
                                <option value="">Latest active / completed</option>
                                {sprintOptions.map((sprint) => (
                                    <option key={sprint._id} value={sprint._id}>
                                        {sprint.name}
                                        {sprint.project
                                            ? ` (${sprint.project})`
                                            : ""}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {error && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                            <span>{error}</span>
                            <button
                                type="button"
                                onClick={() => setReloadKey((k) => k + 1)}
                                className="font-medium underline"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {summary && (
                        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3 lg:grid-cols-5">
                            <div className="rounded-xl border border-border bg-background p-3.5">
                                <p className="text-xs text-muted">Projects</p>
                                <p className="mt-1 text-xl font-bold text-text tabular-nums">
                                    {summary.projects}
                                </p>
                            </div>
                            <div className="rounded-xl border border-border bg-background p-3.5">
                                <p className="text-xs text-muted">Tasks</p>
                                <p className="mt-1 text-xl font-bold text-text tabular-nums">
                                    {summary.tasks}
                                </p>
                            </div>
                            <div className="rounded-xl border border-border bg-background p-3.5">
                                <p className="text-xs text-muted">Done</p>
                                <p className="mt-1 text-xl font-bold text-success tabular-nums">
                                    {summary.done}
                                </p>
                            </div>
                            <div className="rounded-xl border border-border bg-background p-3.5">
                                <p className="text-xs text-muted">Overdue</p>
                                <p className="mt-1 text-xl font-bold text-danger tabular-nums">
                                    {summary.overdue}
                                </p>
                            </div>
                            <div className="rounded-xl border border-border bg-background p-3.5">
                                <p className="text-xs text-muted">
                                    Time Tracked
                                </p>
                                <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                                    {formatDuration(summary.timeMs)}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </DashboardPanel>

            {loading ? (
                <DashboardPanel>
                    <p className="py-8 text-center text-sm text-muted">
                        Loading report data...
                    </p>
                </DashboardPanel>
            ) : report ? (
                <>
                    <ReportCharts report={report} />
                    <ReportTables report={report} />
                </>
            ) : null}
        </section>
    );
}

export default ReportSection;
