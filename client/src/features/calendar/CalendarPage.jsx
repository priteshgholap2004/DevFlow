import { useEffect, useState } from "react";
import { getCalendar, saveCalendarPreferences } from "../../api/calendarApi";
import DashboardPanel from "../../components/common/DashboardPanel";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import { useWorkspace } from "../../hooks/useWorkspace";
import { calendarWindow, formatCalendarDay, moveCalendar } from "./calendarDates";
import { CalendarSchedule, ProjectTimeline } from "./CalendarSchedule";
import TimeTracking from "./TimeTracking";

const views = [["month", "Month"], ["week", "Week"], ["timeline", "Timeline"], ["time", "Time tracking"]];
const fallbackZones = ["America/Los_Angeles", "America/New_York", "Asia/Kolkata", "Asia/Tokyo", "Europe/London", "Pacific/Auckland"];
const timeZones = Intl.supportedValuesOf?.("timeZone") ?? fallbackZones;

function CalendarPreferences({ initial, onSaved }) {
    const [preferences, setPreferences] = useState(initial);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState(null);
    const zones = [...new Set(["UTC", ...timeZones, initial.timeZone])];
    async function save(event) {
        event.preventDefault();
        setPending(true);
        setMessage(null);
        try {
            const { data } = await saveCalendarPreferences(preferences);
            setPreferences(data.data);
            onSaved(data.data);
            setMessage({ text: "Calendar preferences saved." });
        } catch (error) {
            setMessage({ error: true, text: error.response?.data?.message ?? "Could not save calendar preferences." });
        } finally {
            setPending(false);
        }
    }
    return (
        <DashboardPanel title="Calendar preferences" description="Get an in-app reminder at 9 AM local time for open tasks assigned to you.">
            <form className="flex flex-wrap items-end gap-3" onSubmit={save}>
                <label className="grid w-full gap-1 text-sm sm:w-auto">Time zone
                    <select id="calendar-time-zone" className="field min-w-0 max-w-full" value={preferences.timeZone}
                        onChange={(event) => setPreferences({ ...preferences, timeZone: event.target.value })}>
                        {zones.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
                    </select>
                </label>
                <label className="grid w-full gap-1 text-sm sm:w-auto">Deadline reminders
                    <select id="calendar-reminders" className="field" value={preferences.reminderDays}
                        onChange={(event) => setPreferences({ ...preferences, reminderDays: Number(event.target.value) })}>
                        <option value={-1}>Off</option>
                        <option value={0}>On the due date</option>
                        <option value={1}>One day before</option>
                        <option value={3}>Three days before</option>
                    </select>
                </label>
                <Button variant="secondary" type="submit" disabled={pending}>Save calendar preferences</Button>
            </form>
            {message && <p role={message.error ? "alert" : "status"} className={message.error ? "mt-2 text-sm text-danger" : "mt-2 text-sm text-muted"}>{message.text}</p>}
        </DashboardPanel>
    );
}

export default function CalendarPage() {
    const { activeWorkspace, loading: workspaceLoading } = useWorkspace();
    const workspaceId = activeWorkspace?._id;
    const [view, setView] = useState("month");
    const [selected, setSelected] = useState(null);
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const [state, setState] = useState(null);
    const [clock, setClock] = useState(null);
    const [revision, setRevision] = useState(0);
    const today = clock?.today ?? new Date().toISOString().slice(0, 10);
    const day = selected ?? today;
    const apiView = view === "timeline" ? "timeline" : "schedule";
    const filter = view === "timeline" ? "all" : status;
    const overdue = filter === "overdue";
    const { start, end } = calendarWindow(day, view);
    const requestKey = JSON.stringify([workspaceId, start, end, filter, apiView, page]);
    const current = state?.key === requestKey ? state : null;
    const reload = () => setRevision((value) => value + 1);

    useEffect(() => {
        if (workspaceLoading || view === "time") return;
        const controller = new AbortController();
        const { signal } = controller;
        getCalendar({ workspaceId, start, end, status: filter, view: apiView, page }, signal).then(({ data }) => {
            if (!signal.aborted) {
                setClock({ today: data.data.today, preferences: data.data.preferences });
                setState({ key: requestKey, data: data.data });
            }
        }).catch((error) => {
            if (!signal.aborted) setState({ key: requestKey, error: error.response?.data?.message ?? "Could not load the calendar." });
        });
        return () => controller.abort();
    }, [workspaceLoading, workspaceId, start, end, filter, apiView, page, requestKey, revision, view]);

    useEffect(() => {
        const refresh = () => setRevision((value) => value + 1);
        window.addEventListener("focus", refresh);
        const interval = setInterval(refresh, 60_000);
        return () => {
            clearInterval(interval);
            window.removeEventListener("focus", refresh);
        };
    }, []);

    function navigateDay(next) {
        setSelected(next);
        setPage(1);
    }

    function changeView(next) {
        setView(next);
        setPage(1);
    }

    const label = view === "week"
        ? `${formatCalendarDay(start, { month: "short", day: "numeric" })} – ${formatCalendarDay(end, { month: "short", day: "numeric", year: "numeric" })}`
        : formatCalendarDay(start, { month: "long", year: "numeric" });

    return (
        <div className="app-page">
            <PageHeader title="Calendar" description={activeWorkspace?.name ?? "Your workspaces"}>
                {views.map(([key, text]) => <Button key={key} aria-pressed={view === key}
                    variant={view === key ? "primary" : "secondary"} onClick={() => changeView(key)}>{text}</Button>)}
            </PageHeader>
            {view === "time" ? <TimeTracking onChooseTask={() => changeView("month")} /> : <>
                <div className="flex flex-wrap items-center gap-2">
                    {!overdue && <>
                        <Button variant="secondary" aria-label="Previous period" onClick={() => navigateDay(moveCalendar(day, view, -1))}>Previous</Button>
                        <Button variant="secondary" onClick={() => navigateDay(null)}>Today</Button>
                        <Button variant="secondary" aria-label="Next period" onClick={() => navigateDay(moveCalendar(day, view, 1))}>Next</Button>
                        <strong className="text-sm" aria-live="polite">{label}</strong>
                    </>}
                    {view !== "timeline" && <label className="flex flex-wrap items-center gap-2 text-sm sm:ml-auto">Show
                        <select id="calendar-status" className="field" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                            <option value="all">All deadlines</option>
                            <option value="open">Open deadlines</option>
                            <option value="completed">Completed deadlines</option>
                            <option value="overdue">Overdue tasks</option>
                        </select>
                    </label>}
                </div>
                {current?.error ? <p role="alert" className="text-sm text-danger">{current.error} <Button variant="secondary" onClick={reload}>Retry</Button></p>
                    : current?.data ? view === "timeline" ? <ProjectTimeline projects={current.data.projects} range={{ start, end }} />
                        : <CalendarSchedule data={current.data} range={{ start, end }} status={filter} overdue={overdue} />
                        : <p role="status" className="text-sm text-muted">Loading calendar…</p>}
                {(page > 1 || current?.data?.hasMore) && <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous page</Button>
                    <span className="text-sm text-muted">Page {page}</span>
                    <Button variant="secondary" disabled={!current?.data?.hasMore} onClick={() => setPage(page + 1)}>Next page</Button>
                </div>}
                {clock && <CalendarPreferences initial={clock.preferences} onSaved={(preferences) => {
                    setClock({ ...clock, preferences });
                    reload();
                }} />}
            </>}
        </div>
    );
}
