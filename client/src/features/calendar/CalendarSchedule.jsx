import { Link } from "react-router-dom";
import DashboardPanel from "../../components/common/DashboardPanel";
import { cn } from "../../lib/utils";
import { calendarWindow, dayDistance, formatCalendarDay, stepDay } from "./calendarDates";

const dayLabel = (day) => formatCalendarDay(day, { weekday: "long", month: "short", day: "numeric" });

function Deadline({ event, today }) {
    const status = event.done ? "Completed" : event.dueDay < today ? "Overdue" : event.type;
    return (
        <li className="min-w-0 rounded-lg border border-border bg-card px-2 py-1.5">
            <Link className="block break-words text-sm font-medium text-primary hover:underline" to={event.to}>{event.title}</Link>
            <p className={cn("break-words text-xs", status === "Overdue" ? "text-danger" : "text-muted")}>
                {event.type}{event.type !== status && ` · ${status}`}{event.projectName && ` · ${event.projectName}`}
            </p>
        </li>
    );
}

function getDeadlines(data, start, end, status) {
    const events = data.tasks.map((task) => ({
        ...task, key: task._id, type: "Task", done: task.status === "Done", to: `/dashboard/tasks/${task._id}`,
    }));
    for (const project of data.projects) {
        const to = `/dashboard/projects/${project._id}`;
        const done = project.status === "Completed";
        if (project.dueDay >= start && project.dueDay <= end &&
            (status === "all" || (status === "completed" ? done : !done))) {
            events.push({ key: project._id, title: project.name, dueDay: project.dueDay, type: "Project deadline", done, to });
        }
        events.push(...project.milestones.map((item, index) => ({
            ...item, key: `${project._id}-milestone-${index}`, type: "Milestone", projectName: project.name, to,
        })));
    }
    const groups = new Map();
    for (const item of events) {
        if (!groups.has(item.dueDay)) groups.set(item.dueDay, []);
        groups.get(item.dueDay).push(item);
    }
    return groups;
}

export function CalendarSchedule({ data, range: { start, end }, overdue, status }) {
    const groups = getDeadlines(data, start, end, status);
    const agenda = [...groups].sort(([a], [b]) => overdue ? b.localeCompare(a) : a.localeCompare(b));
    const first = calendarWindow(start, "week").start;
    const last = calendarWindow(end, "week").end;
    const days = Array.from({ length: dayDistance(first, last) + 1 }, (_, index) => stepDay(first, index));
    return (
        <DashboardPanel title={overdue ? "Overdue tasks" : "Schedule"}>
            {!agenda.length && <p className="py-3 text-sm text-muted">{overdue ? "No overdue tasks." : "No deadlines or milestones in this period."}</p>}
            {agenda.length > 0 && <div className={overdue ? "" : "lg:hidden"}>
                <ol className="space-y-4" aria-label="Agenda">
                    {agenda.map(([day, entries]) => <li key={day}>
                        <h3 className="mb-2 text-sm font-semibold">{dayLabel(day)}{day === data.today && " · Today"}</h3>
                        <ul className="space-y-2">{entries.map((event) => <Deadline key={event.key} event={event} today={data.today} />)}</ul>
                    </li>)}
                </ol>
            </div>}
            {!overdue && <div className="hidden lg:block">
                <div className="grid grid-cols-7 pb-2 text-center text-xs font-semibold text-muted" aria-hidden="true">
                    {days.slice(0, 7).map((day) => <span key={day}>{formatCalendarDay(day, { weekday: "short" })}</span>)}
                </div>
                <ol className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border bg-border" aria-label="Calendar days">
                    {days.map((day) => <li key={day} aria-label={dayLabel(day)} className={cn("min-h-24 min-w-0 space-y-2 p-2",
                        day === data.today ? "bg-primary/10" : day < start || day > end ? "bg-elevated text-muted" : "bg-card")}>
                        <time dateTime={day} className="block text-xs font-semibold" aria-current={day === data.today ? "date" : undefined}>{Number(day.slice(-2))}</time>
                        <ul className="space-y-1">{groups.get(day)?.map((event) => <Deadline key={event.key} event={event} today={data.today} />)}</ul>
                    </li>)}
                </ol>
            </div>}
        </DashboardPanel>
    );
}

export function ProjectTimeline({ projects, range: { start, end } }) {
    const days = dayDistance(start, end) + 1;
    return (
        <DashboardPanel title="Project timeline" description="Project date ranges and milestones for this month.">
            {!projects.length && <p className="text-sm text-muted">No projects scheduled in this period.</p>}
            {!!projects.length && <div className="flex justify-between border-b border-border pb-2 text-xs text-muted">
                <span>{dayLabel(start)}</span><span>{dayLabel(end)}</span>
            </div>}
            <ul className="divide-y divide-border">
                {projects.map((project) => {
                    const rangeStart = project.startDay ?? project.dueDay;
                    const visible = project.dueDay >= start && rangeStart <= end;
                    const from = Math.max(0, dayDistance(start, rangeStart));
                    const through = Math.min(days, dayDistance(start, project.dueDay) + 1);
                    return <li key={project._id} className="space-y-2 py-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                            <Link className="break-words font-semibold text-primary hover:underline" to={`/dashboard/projects/${project._id}`}>{project.name}</Link>
                            <span className="text-xs text-muted">{project.startDay ? `${dayLabel(project.startDay)} – ` : "Due "}{dayLabel(project.dueDay)}</span>
                        </div>
                        <div className="relative h-6 overflow-hidden rounded-md border border-border bg-elevated" aria-hidden="true">
                            {visible && <span className="absolute inset-y-1 rounded bg-action" style={{ left: `${from / days * 100}%`, width: `${(through - from) / days * 100}%` }} />}
                            {project.milestones.map((milestone, i) => <span key={i} className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-sm border border-current bg-card text-text"
                                style={{ left: `${(dayDistance(start, milestone.dueDay) + .5) / days * 100}%` }} />)}
                        </div>
                        {!!project.milestones.length && <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                            {project.milestones.map((milestone, i) => <li key={i}>{milestone.title} · {dayLabel(milestone.dueDay)}{milestone.done && " · Completed"}</li>)}
                        </ul>}
                    </li>;
                })}
            </ul>
        </DashboardPanel>
    );
}
