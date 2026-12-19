const dayMs = 86_400_000;
const utcDay = (date) => date.toISOString().slice(0, 10);

export function stepDay(day, amount) {
    return utcDay(new Date(new Date(day).getTime() + amount * dayMs));
}

export function dayDistance(from, to) {
    return (new Date(to) - new Date(from)) / dayMs;
}

export function calendarWindow(day, view) {
    if (view === "week") {
        const weekday = new Date(day).getUTCDay();
        const start = stepDay(day, -((weekday + 6) % 7));
        return { start, end: stepDay(start, 6) };
    }
    const start = `${day.slice(0, 7)}-01`;
    const next = new Date(start);
    next.setUTCMonth(next.getUTCMonth() + 1);
    return { start, end: stepDay(utcDay(next), -1) };
}

export function moveCalendar(day, view, amount) {
    if (view === "week") return stepDay(day, amount * 7);
    const next = new Date(calendarWindow(day, view).start);
    next.setUTCMonth(next.getUTCMonth() + amount);
    return utcDay(next);
}

export function formatCalendarDay(day, options) {
    return new Date(day).toLocaleDateString(undefined, { ...options, timeZone: "UTC" });
}

export function formatElapsed(milliseconds) {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map((value) => String(value).padStart(2, "0")).join(":");
}
