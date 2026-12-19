import { httpError } from "./httpError.js";

export const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

export function zonedClock(date, timeZone) {
    const format = new Intl.DateTimeFormat("en-CA", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", hourCycle: "h23",
    });
    const parts = Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, value]));
    return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function offsetDay(day, amount) {
    const date = new Date(day);
    date.setUTCDate(date.getUTCDate() + amount);
    return dayKey(date);
}

export function validateDueDate(value) {
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value) ||
        !Number.isFinite(Date.parse(value)) || dayKey(value) !== value.slice(0, 10)) {
        throw httpError(400, "Invalid due date.");
    }
}

export function weeklyVelocity(tasks, today) {
    const days = new Map();
    for (let offset = -6; offset <= 0; offset++) {
        const date = offsetDay(today, offset);
        const label = new Date(date).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
        days.set(date, { date, label, created: 0, completed: 0 });
    }
    for (const task of tasks) {
        const created = task.createdAt && days.get(dayKey(task.createdAt));
        const completed = task.completedAt && days.get(dayKey(task.completedAt));
        if (created) created.created++;
        if (completed && task.status === "Done") completed.completed++;
    }
    return [...days.values()];
}
