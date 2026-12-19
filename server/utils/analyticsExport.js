import PDFDocument from "pdfkit";

export function csvCell(value) {
    let text = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) {
        text = `'${text}`;
    }
    if (/[",\r\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
}

export function formatDuration(ms = 0) {
    const totalMinutes = Math.round(Math.max(0, Number(ms) || 0) / 60_000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
}

export function buildReportCsv(report) {
    const lines = [];
    const pushRow = (cells) => lines.push(cells.map(csvCell).join(","));

    pushRow(["DevFlow Analytics Report"]);
    pushRow(["Start Date (UTC)", report.filters.start]);
    pushRow(["End Date (UTC)", report.filters.end]);
    pushRow(["Project Filter", report.filters.projectId || "All visible projects"]);
    lines.push("");

    pushRow(["Summary", "Value"]);
    pushRow(["Projects", report.summary.projects]);
    pushRow(["Tasks", report.summary.tasks]);
    pushRow(["Done", report.summary.done]);
    pushRow(["Overdue", report.summary.overdue]);
    pushRow(["Undated Completed", report.summary.undatedCompleted]);
    pushRow(["Tracked Time", formatDuration(report.summary.timeMs)]);
    pushRow(["Tracked Time (ms)", report.summary.timeMs]);
    lines.push("");

    pushRow(["Daily Trends"]);
    pushRow(["Date", "Created", "Completed", "Reopened", "Tracked Time (ms)"]);
    for (const day of report.trends) {
        pushRow([day.date, day.created, day.completed, day.reopened, day.timeMs]);
    }
    lines.push("");

    pushRow(["Projects"]);
    pushRow(["Name", "Status", "Tasks", "Done", "Overdue", "Tracked Time (ms)"]);
    for (const project of report.projects) {
        pushRow([
            project.name,
            project.status,
            project.tasks,
            project.done,
            project.overdue,
            project.timeMs,
        ]);
    }
    lines.push("");

    pushRow(["Workload"]);
    pushRow(["Member", "Open", "Done", "Overdue"]);
    for (const row of report.workload) {
        pushRow([row.name, row.open, row.done, row.overdue]);
    }
    lines.push("");

    pushRow(["Sprint Velocity"]);
    pushRow([
        "Sprint",
        "Project",
        "Assigned Tasks",
        "Completed Tasks",
        "Committed Points",
        "Completed Points",
    ]);
    for (const sprint of report.velocity) {
        pushRow([
            sprint.name,
            sprint.project || "",
            sprint.assignedTasks ?? 0,
            sprint.completedTasks ?? 0,
            sprint.committedPoints ?? 0,
            sprint.completedPoints ?? 0,
        ]);
    }
    lines.push("");

    if (report.burndown) {
        pushRow(["Sprint Burndown", report.burndown.name]);
        if (report.burndown.points.length > 0) {
            pushRow(["Date", "Remaining Points"]);
            for (const point of report.burndown.points) {
                pushRow([point.date, point.remaining]);
            }
        } else {
            pushRow(["Note", report.burndown.reason || "No burndown data."]);
        }
        lines.push("");
    }

    pushRow(["Report Notes"]);
    for (const note of report.notes) {
        pushRow([note]);
    }

    return lines.join("\r\n") + "\r\n";
}

export function buildReportPdf(report) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 44, size: "A4" });
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        const heading = (title) => {
            if (doc.y > 700) doc.addPage();
            doc.moveDown(0.8);
            doc.font("Helvetica-Bold").fontSize(13).fillColor("#0F172A").text(title);
            doc.moveDown(0.25);
            doc.font("Helvetica").fontSize(10).fillColor("#334155");
        };

        doc.font("Helvetica-Bold").fontSize(18).fillColor("#0F172A").text("DevFlow Analytics Report");
        doc.moveDown(0.2);
        doc.font("Helvetica").fontSize(10).fillColor("#475569").text(
            `Range: ${report.filters.start} to ${report.filters.end} (UTC)`
        );
        doc.text(
            `Project filter: ${report.filters.projectId || "All visible projects"}`
        );

        heading("Summary");
        doc.text(
            `Projects: ${report.summary.projects}   |   Tasks: ${report.summary.tasks}   |   Done: ${report.summary.done}   |   Overdue: ${report.summary.overdue}`
        );
        doc.text(
            `Undated Completed: ${report.summary.undatedCompleted}   |   Tracked Time: ${formatDuration(report.summary.timeMs)}`
        );

        heading("Project Breakdown");
        if (report.projects.length === 0) {
            doc.text("No projects in this report scope.");
        } else {
            for (const project of report.projects) {
                if (doc.y > 750) doc.addPage();
                doc.text(
                    `${project.name} (${project.status}) — ${project.done}/${project.tasks} done, ${project.overdue} overdue, ${formatDuration(project.timeMs)}`
                );
            }
        }

        heading("Team Workload");
        if (report.workload.length === 0) {
            doc.text("No task assignments in this report scope.");
        } else {
            for (const row of report.workload) {
                if (doc.y > 750) doc.addPage();
                doc.text(
                    `${row.name}: ${row.open} open, ${row.done} done, ${row.overdue} overdue`
                );
            }
        }

        heading("Sprint Velocity");
        if (report.velocity.length === 0) {
            doc.text("No completed sprints with saved totals in this date range.");
        } else {
            for (const sprint of report.velocity) {
                if (doc.y > 750) doc.addPage();
                doc.text(
                    `${sprint.name}${sprint.project ? ` (${sprint.project})` : ""}: ${sprint.completedPoints ?? 0}/${sprint.committedPoints ?? 0} pts (${sprint.completedTasks ?? 0}/${sprint.assignedTasks ?? 0} tasks)`
                );
            }
        }

        heading("Sprint Burndown");
        if (!report.burndown) {
            doc.text("No active or completed sprint in this scope.");
        } else if (report.burndown.points.length === 0) {
            doc.text(
                `${report.burndown.name}: ${report.burndown.reason || "No burndown data."}`
            );
        } else {
            doc.text(report.burndown.name);
            for (const point of report.burndown.points) {
                if (doc.y > 750) doc.addPage();
                doc.text(`${point.date}: ${point.remaining} pts remaining`);
            }
        }

        heading("Daily Trends");
        for (const day of report.trends) {
            if (
                day.created === 0 &&
                day.completed === 0 &&
                day.reopened === 0 &&
                day.timeMs === 0
            ) {
                continue;
            }
            if (doc.y > 750) doc.addPage();
            doc.text(
                `${day.date} — created: ${day.created}, completed: ${day.completed}, reopened: ${day.reopened}, time: ${formatDuration(day.timeMs)}`
            );
        }

        heading("Notes");
        for (const note of report.notes) {
            if (doc.y > 750) doc.addPage();
            doc.fontSize(9).fillColor("#475569").text(`• ${note}`);
        }

        doc.end();
    });
}
