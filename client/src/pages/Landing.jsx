import {
    ArrowRight,
    BarChart3,
    CalendarDays,
    CheckCircle2,
    Code2,
    FolderKanban,
    GitBranch,
    Lock,
    ShieldCheck,
    Sparkles,
    Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "../components/layout/Brand";
import ThemeToggle from "../components/ui/ThemeToggle";

const features = [
    {
        icon: FolderKanban,
        title: "Projects & Kanban Board",
        description:
            "Manage shared or restricted projects with milestones, templates, archiving, persisted board ordering, subtasks, checklists, comments, and private attachments.",
    },
    {
        icon: Users,
        title: "Workspaces & Collaboration",
        description:
            "Separate personal and team workspaces with Owner, Admin, and Member roles, expiring invitations, workload summaries, and live notifications.",
    },
    {
        icon: CalendarDays,
        title: "Calendar & Time Tracking",
        description:
            "Switch between month, week, agenda, and timeline views with saved time zones, opt-in deadline reminders, and persistent private task timers.",
    },
    {
        icon: Code2,
        title: "Developer & Agile Tools",
        description:
            "Track bugs alongside tasks, estimate story points in the backlog, run sprints with rollover totals, and publish safe Markdown docs, snippets, and releases.",
    },
    {
        icon: BarChart3,
        title: "Analytics & Exports",
        description:
            "Inspect UTC date-range trends, reopened tasks, sprint velocity, burndown, and team workload. Export filtered reports to CSV or PDF.",
    },
    {
        icon: GitBranch,
        title: "Optional GitHub & AI",
        description:
            "Link repositories read-only with GitHub App OAuth and signed webhooks. Use optional, consent-gated AI drafts that require review before saving.",
    },
];

const workflowSteps = [
    {
        step: "01",
        title: "Set up your workspace",
        description:
            "Start in your personal workspace or create a team space, invite collaborators by email, and assign roles.",
    },
    {
        step: "02",
        title: "Plan projects & sprints",
        description:
            "Create projects from scratch or templates, break work into tasks and bugs, set milestones, and schedule sprints.",
    },
    {
        step: "03",
        title: "Track progress & report",
        description:
            "Move cards on the board, log task time, follow calendar deadlines, and export accurate CSV or PDF reports.",
    },
];

const securityPoints = [
    {
        icon: ShieldCheck,
        title: "Server-side role policy",
        description:
            "Every read, mutation, attachment download, search, and export enforces current workspace and restricted-project membership on the API.",
    },
    {
        icon: Lock,
        title: "Account & session protection",
        description:
            "Email OTP verification, single-use password recovery, session revocation after sensitive changes, rate limiting, and strict CORS.",
    },
    {
        icon: CheckCircle2,
        title: "Transactional consistency",
        description:
            "Derived project stats, safe member removal cleanup, UTC-consistent deadlines, and MongoDB transactions for multi-document operations.",
    },
    {
        icon: Sparkles,
        title: "Consent-first integrations",
        description:
            "GitHub and AI stay cleanly optional. User tokens are encrypted at rest, webhooks verify signatures, and AI never saves autonomously.",
    },
];

const techStack = [
    "React 19",
    "Vite",
    "Tailwind CSS",
    "Node.js",
    "Express 5",
    "MongoDB & Mongoose",
    "PDFKit",
    "GitHub App OAuth",
];

const previewTasks = [
    {
        title: "Finalize release checklist",
        priority: "High",
        status: "In Progress",
        priorityTone: "bg-danger/10 text-danger",
    },
    {
        title: "Review sprint burndown baseline",
        priority: "Medium",
        status: "Review",
        priorityTone: "bg-warning/15 text-warning",
    },
    {
        title: "Verify API security headers",
        priority: "Low",
        status: "Done",
        priorityTone: "bg-success/10 text-success",
    },
];

export default function Landing() {
    return (
        <div className="min-h-dvh bg-background text-text">
            {/* Header */}
            <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
                    <Brand />

                    <nav
                        aria-label="Primary"
                        className="hidden items-center gap-6 text-sm font-medium text-muted md:flex"
                    >
                        <a href="#features" className="transition hover:text-text">
                            Features
                        </a>
                        <a href="#workflow" className="transition hover:text-text">
                            Workflow
                        </a>
                        <a href="#security" className="transition hover:text-text">
                            Security
                        </a>
                        <a href="#stack" className="transition hover:text-text">
                            Stack
                        </a>
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <ThemeToggle />
                        <Link
                            to="/login"
                            className="rounded-lg px-3 py-2 text-sm font-semibold text-text transition hover:bg-hover"
                        >
                            Sign in
                        </Link>
                        <Link
                            to="/register"
                            className="hidden min-h-10 items-center gap-1.5 rounded-lg bg-action px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-primaryHover sm:inline-flex"
                        >
                            Get started
                        </Link>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero */}
                <section className="border-b border-border bg-card">
                    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.08fr_1fr] lg:items-center lg:py-20">
                        <div>
                            <p className="inline-flex items-center rounded-lg border border-border bg-elevated px-3 py-1 text-xs font-semibold text-primary">
                                Developer Project &amp; Task Workspace
                            </p>
                            <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight text-text sm:text-5xl lg:text-[54px]">
                                Ship software projects with clarity and control
                            </h1>
                            <p className="mt-5 max-w-lg text-base leading-7 text-muted sm:text-lg">
                                Plan projects, manage sprints and bugs, track time, collaborate across workspaces, and export accurate reports—built for solo developers and small engineering teams.
                            </p>

                            <div className="mt-7 flex flex-wrap items-center gap-3">
                                <Link
                                    to="/register"
                                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primaryHover"
                                >
                                    Create an account
                                    <ArrowRight size={17} aria-hidden="true" />
                                </Link>
                                <Link
                                    to="/login"
                                    className="inline-flex min-h-11 items-center rounded-lg border border-outline px-5 py-2.5 text-sm font-semibold text-text transition hover:bg-elevated"
                                >
                                    Sign in
                                </Link>
                            </div>
                        </div>

                        {/* Product Preview */}
                        <div
                            aria-label="Workspace preview"
                            className="overflow-hidden rounded-xl border border-border bg-background shadow-card"
                        >
                            <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2.5">
                                <span className="text-xs font-semibold text-text">
                                    Workspace preview
                                </span>
                                <span className="rounded bg-elevated px-2 py-0.5 text-[11px] font-medium text-muted">
                                    Product &amp; Engineering
                                </span>
                            </div>

                            <div className="space-y-4 p-4 sm:p-5">
                                <div className="grid grid-cols-3 gap-2.5">
                                    <div className="rounded-lg border border-border bg-card p-3">
                                        <p className="text-[11px] text-muted">
                                            Projects
                                        </p>
                                        <p className="mt-1 text-lg font-semibold text-text tabular-nums">
                                            3
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-border bg-card p-3">
                                        <p className="text-[11px] text-muted">
                                            Done Tasks
                                        </p>
                                        <p className="mt-1 text-lg font-semibold text-success tabular-nums">
                                            12
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-border bg-card p-3">
                                        <p className="text-[11px] text-muted">
                                            Completion
                                        </p>
                                        <p className="mt-1 text-lg font-semibold text-primary tabular-nums">
                                            75%
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-lg border border-border bg-card p-3.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-text">
                                            DevFlow Web App
                                        </span>
                                        <span className="font-medium text-muted tabular-nums">
                                            75%
                                        </span>
                                    </div>
                                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-elevated">
                                        <div
                                            className="h-full rounded-full bg-action"
                                            style={{ width: "75%" }}
                                        />
                                    </div>
                                </div>

                                <ul className="space-y-2">
                                    {previewTasks.map((task) => (
                                        <li
                                            key={task.title}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-semibold text-text sm:text-sm">
                                                    {task.title}
                                                </p>
                                                <p className="text-[11px] text-muted">
                                                    {task.status}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${task.priorityTone}`}
                                            >
                                                {task.priority}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features */}
                <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-16">
                    <div className="max-w-2xl">
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Features
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
                            Everything needed to take work from backlog to release
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
                            Every module shares the same workspace permissions, consistent UTC dates, and clean light and dark themes.
                        </p>
                    </div>

                    <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {features.map(({ icon: Icon, title, description }) => (
                            <li
                                key={title}
                                className="rounded-xl border border-border bg-card p-5 shadow-card"
                            >
                                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                                    <Icon size={20} aria-hidden="true" />
                                </span>
                                <h3 className="mt-4 text-base font-semibold text-text">
                                    {title}
                                </h3>
                                <p className="mt-1.5 text-sm leading-6 text-muted">
                                    {description}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Workflow */}
                <section id="workflow" className="border-y border-border bg-card">
                    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-16">
                        <div className="max-w-2xl">
                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                Workflow
                            </p>
                            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
                                Built for straightforward daily execution
                            </h2>
                        </div>

                        <ol className="mt-8 grid gap-6 md:grid-cols-3">
                            {workflowSteps.map((item) => (
                                <li
                                    key={item.step}
                                    className="rounded-xl border border-border bg-background p-5"
                                >
                                    <span className="font-mono text-xs font-semibold text-primary">
                                        {item.step}
                                    </span>
                                    <h3 className="mt-2 text-base font-semibold text-text">
                                        {item.title}
                                    </h3>
                                    <p className="mt-1.5 text-sm leading-6 text-muted">
                                        {item.description}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Security */}
                <section id="security" className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-16">
                    <div className="max-w-2xl">
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Security &amp; Engineering
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
                            Designed with strict boundaries by default
                        </h2>
                    </div>

                    <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                        {securityPoints.map(({ icon: Icon, title, description }) => (
                            <li
                                key={title}
                                className="flex gap-4 rounded-xl border border-border bg-card p-5 shadow-card"
                            >
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                    <Icon size={20} aria-hidden="true" />
                                </span>
                                <div>
                                    <h3 className="text-sm font-semibold text-text sm:text-base">
                                        {title}
                                    </h3>
                                    <p className="mt-1 text-sm leading-6 text-muted">
                                        {description}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Tech Stack */}
                <section id="stack" className="border-y border-border bg-card">
                    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                    Technology Stack
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-text">
                                    Modern full-stack architecture
                                </h2>
                            </div>
                            <ul className="flex flex-wrap gap-2">
                                {techStack.map((tech) => (
                                    <li
                                        key={tech}
                                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-text"
                                    >
                                        {tech}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Final CTA */}
                <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-16">
                    <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-card p-6 shadow-card sm:p-10 md:flex-row md:items-center">
                        <div>
                            <h2 className="text-2xl font-semibold tracking-tight text-text">
                                Ready to organize your next project?
                            </h2>
                            <p className="mt-1.5 text-sm text-muted sm:text-base">
                                Create an account to start tracking projects, sprints, deadlines, and reports in one workspace.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                to="/register"
                                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primaryHover"
                            >
                                Create an account
                                <ArrowRight size={17} aria-hidden="true" />
                            </Link>
                            <Link
                                to="/login"
                                className="inline-flex min-h-11 items-center rounded-lg border border-outline px-5 py-2.5 text-sm font-semibold text-text transition hover:bg-elevated"
                            >
                                Sign in
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-border bg-card">
                <div className="mx-auto flex flex-col items-start justify-between gap-4 max-w-6xl px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:px-8">
                    <div className="space-y-1">
                        <Brand />
                        <p className="text-xs text-muted">
                            Developer-focused project and task management workspace.
                        </p>
                    </div>
                    <nav
                        aria-label="Footer"
                        className="flex flex-wrap items-center gap-5 text-xs font-medium"
                    >
                        <a href="#features" className="hover:text-text">
                            Features
                        </a>
                        <a href="#workflow" className="hover:text-text">
                            Workflow
                        </a>
                        <a href="#security" className="hover:text-text">
                            Security
                        </a>
                        <Link to="/login" className="hover:text-text">
                            Sign in
                        </Link>
                        <Link to="/register" className="hover:text-text">
                            Create account
                        </Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
