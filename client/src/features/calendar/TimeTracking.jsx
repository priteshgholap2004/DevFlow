import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTime, startTime, stopTime } from "../../api/calendarApi";
import Button from "../../components/ui/Button";
import DashboardPanel from "../../components/common/DashboardPanel";
import { formatElapsed } from "./calendarDates";

function RunningTime({ startedAt, serverOffset }) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);
    return <span className="font-mono tabular-nums" aria-label="Elapsed time">{formatElapsed(now + serverOffset - new Date(startedAt))}</span>;
}

export default function TimeTracking({ task, onChooseTask }) {
    const taskId = task?._id;
    const [activePage, setActivePage] = useState(1);
    const [state, setState] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [actionError, setActionError] = useState("");
    const [pending, setPending] = useState(false);
    const [version, setVersion] = useState(0);
    const refresh = () => setVersion((value) => value + 1);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        const refetch = () => setVersion((value) => value + 1);
        window.addEventListener("focus", refetch);
        getTime({ taskId, page: activePage }, signal).then(({ data }) => {
            if (!signal.aborted) {
                setState({ page: activePage, data: data.data, serverOffset: new Date(data.data.now).getTime() - Date.now() });
                setLoadError("");
            }
        }).catch((error) => {
            if (!signal.aborted) setLoadError(error.response?.data?.message ?? "Could not load your time entries.");
        });
        return () => {
            controller.abort();
            window.removeEventListener("focus", refetch);
        };
    }, [taskId, activePage, version]);

    async function perform(action) {
        setPending(true);
        setActionError("");
        try {
            await action();
        } catch (error) {
            setActionError(error.response?.data?.message ?? "Could not update your timer.");
        } finally {
            refresh();
            setPending(false);
        }
    }

    const current = state?.page === activePage ? state.data : null;
    const active = current?.active;
    const timeZone = current?.timeZone ?? "UTC";
    const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short", timeZone });
    return (
        <DashboardPanel title="Time tracking" description="Your private timer and recent time entries.">
            {loadError && <p role="alert" className="mb-3 text-sm text-danger">{loadError} <Button variant="secondary" onClick={refresh}>Retry</Button></p>}
            {actionError && <p role="alert" className="mb-3 text-sm text-danger">{actionError}</p>}
            {!current && !loadError && <p role="status" className="text-sm text-muted">Loading time entries…</p>}
            {active && <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
                <RunningTime startedAt={active.startedAt} serverOffset={state.serverOffset} />
                {active.task ? <Link className="break-words font-medium text-primary hover:underline" to={`/dashboard/tasks/${active.task._id}`}>{active.task.title}</Link> : <span>Unavailable task</span>}
                <Button variant="secondary" disabled={pending} onClick={() => perform(() => stopTime(active._id))}>Stop timer</Button>
            </div>}
            {current && !active && (task ? !task.archived && <Button disabled={pending} onClick={() => perform(() => startTime(taskId))}>Start timer</Button>
                : <><p className="mb-2 text-sm text-muted">Open a task to start its timer.</p><Button variant="secondary" onClick={onChooseTask}>Show calendar</Button></>)}
            {current?.entries.length > 0 && <ul className="mt-4 divide-y divide-border text-sm">
                {current.entries.map((entry) => <li key={entry._id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                    <div className="min-w-0 break-words">
                        {entry.task ? <Link className="font-medium text-primary hover:underline" to={`/dashboard/tasks/${entry.task._id}`}>{entry.task.title}</Link> : <span>Unavailable task</span>}
                        <p className="text-xs text-muted">{dateTime.format(new Date(entry.startedAt))} · {timeZone}</p>
                    </div>
                    <span className="font-mono tabular-nums">{formatElapsed(new Date(entry.stoppedAt) - new Date(entry.startedAt))}</span>
                </li>)}
            </ul>}
            {current && !current.entries.length && <p className="mt-3 text-sm text-muted">No completed time entries on this page.</p>}
            {(activePage > 1 || current?.hasMore) && <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="secondary" disabled={activePage === 1} onClick={() => setActivePage(activePage - 1)}>Newer entries</Button>
                <Button variant="secondary" disabled={!current?.hasMore} onClick={() => setActivePage(activePage + 1)}>Older entries</Button>
            </div>}
        </DashboardPanel>
    );
}
