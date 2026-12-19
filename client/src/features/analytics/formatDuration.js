export function formatDuration(ms = 0) {
    const totalMinutes = Math.round(Math.max(0, Number(ms) || 0) / 60_000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
}

export function utcToday() {
    return new Date().toISOString().slice(0, 10);
}

export function utcOffsetDays(isoDay, delta) {
    const date = new Date(`${isoDay}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + delta);
    return date.toISOString().slice(0, 10);
}
