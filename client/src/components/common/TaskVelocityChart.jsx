export default function TaskVelocityChart({ days }) {
    const max = Math.max(0, ...days.flatMap(({ created, completed }) => [created, completed]));
    if (!max) return <p className="py-8 text-sm text-muted">No task activity in the last 7 days.</p>;

    const step = Math.ceil(max / 4);
    const chartMax = step * 4;
    const ticks = [4, 3, 2, 1, 0].map((tick) => tick * step);

    return (
        <figure className="relative min-w-0">
            <figcaption className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Created</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success" />Completed</span>
            </figcaption>
            <div aria-hidden="true" className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-[10px] text-muted">
                <div className="flex h-36 flex-col justify-between text-right tabular-nums">
                    {ticks.map((tick) => <span key={tick}>{tick}</span>)}
                </div>
                <div className="relative grid grid-cols-7">
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex h-36 flex-col justify-between">
                        {ticks.map((tick) => <span key={tick} className="border-t border-border" />)}
                    </div>
                    {days.map((day) => (
                        <div key={day.date} className="relative flex min-w-0 flex-col items-center">
                            <div className="flex h-36 w-full max-w-12 items-end justify-center gap-0.5 px-0.5 sm:gap-1">
                                <span title={`${day.label}: ${day.created} created`} className="w-[38%] rounded-t bg-primary" style={{ height: `${day.created / chartMax * 100}%` }} />
                                <span title={`${day.label}: ${day.completed} completed`} className="w-[38%] rounded-t bg-success" style={{ height: `${day.completed / chartMax * 100}%` }} />
                            </div>
                            <span className="mt-1.5">{day.label}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="sr-only left-0 top-0">
                <table>
                    <caption>Tasks created and completed in the last 7 days</caption>
                    <thead><tr><th scope="col">Date</th><th scope="col">Created</th><th scope="col">Completed</th></tr></thead>
                    <tbody>{days.map((day) => (
                        <tr key={day.date}><th scope="row">{day.date}</th><td>{day.created}</td><td>{day.completed}</td></tr>
                    ))}</tbody>
                </table>
            </div>
        </figure>
    );
}
