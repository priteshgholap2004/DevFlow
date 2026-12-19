import assert from "node:assert/strict";
import test, { after, before, describe } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

let vite;

before(async () => {
    vite = await createServer({
        server: { middlewareMode: true },
        appType: "custom",
        logLevel: "silent",
    });
});

after(async () => {
    if (vite) {
        await vite.close();
    }
});

describe("Client Utilities", () => {
    test("cn merges conflicting Tailwind classes and formatDate formats ISO strings", async () => {
        const { cn, formatDate } = await vite.ssrLoadModule("/src/lib/utils.js");

        assert.equal(cn("px-2 py-1", "px-4"), "py-1 px-4");
        assert.equal(formatDate(""), "");
        assert.match(formatDate("2026-12-20T00:00:00.000Z"), /2026/);
    });
});

describe("Client UI Components & Pages", () => {
    test("renders Button variants and Avatar initials", async () => {
        const { default: Button } = await vite.ssrLoadModule(
            "/src/components/ui/Button.jsx"
        );
        const { default: Avatar } = await vite.ssrLoadModule(
            "/src/components/ui/Avatar.jsx"
        );

        const btnHtml = renderToStaticMarkup(
            React.createElement(Button, { variant: "danger" }, "Delete Item")
        );
        assert.match(btnHtml, /Delete Item/);
        assert.match(btnHtml, /bg-danger/);

        const avatarHtml = renderToStaticMarkup(
            React.createElement(Avatar, { name: "Pritesh Gholap" })
        );
        assert.match(avatarHtml, /PG/);
    });

    test("renders Auth pages (Login, Register) and NotFound inside MemoryRouter", async () => {
        const { AuthContext } = await vite.ssrLoadModule(
            "/src/context/auth-context.js"
        );
        const { ThemeContext } = await vite.ssrLoadModule(
            "/src/context/theme-context.js"
        );
        const { default: Login } = await vite.ssrLoadModule(
            "/src/pages/Login.jsx"
        );
        const { default: Register } = await vite.ssrLoadModule(
            "/src/pages/Register.jsx"
        );
        const { default: NotFound } = await vite.ssrLoadModule(
            "/src/pages/NotFound.jsx"
        );

        const authValue = {
            user: null,
            loading: false,
            login: () => {},
            logout: () => {},
            updateUser: () => {},
            isAuthenticated: false,
        };

        const themeValue = {
            theme: "light",
            isDark: false,
            setTheme: () => {},
            toggleTheme: () => {},
        };

        const wrap = (element) =>
            renderToStaticMarkup(
                React.createElement(
                    MemoryRouter,
                    null,
                    React.createElement(
                        ThemeContext.Provider,
                        { value: themeValue },
                        React.createElement(
                            AuthContext.Provider,
                            { value: authValue },
                            element
                        )
                    )
                )
            );

        const loginHtml = wrap(React.createElement(Login));
        assert.match(loginHtml, /Login/);
        assert.match(loginHtml, /Create one/);

        const registerHtml = wrap(React.createElement(Register));
        assert.match(registerHtml, /Create Account/);
        assert.match(registerHtml, /Sign in/);

        const notFoundHtml = wrap(React.createElement(NotFound));
        assert.match(notFoundHtml, /Page Not Found/);
        assert.match(notFoundHtml, /Back to Login/);
    });

    test("renders Dashboard widgets, ProjectCard, TaskRow, and Settings", async () => {
        const { AuthContext } = await vite.ssrLoadModule(
            "/src/context/auth-context.js"
        );
        const { ThemeContext } = await vite.ssrLoadModule(
            "/src/context/theme-context.js"
        );
        const { default: DashboardHeader } = await vite.ssrLoadModule(
            "/src/features/dashboard/components/DashboardHeader.jsx"
        );
        const { default: StatsGrid } = await vite.ssrLoadModule(
            "/src/features/dashboard/components/StatsGrid.jsx"
        );
        const { default: UpcomingDeadlines } = await vite.ssrLoadModule(
            "/src/features/dashboard/components/UpcomingDeadlines.jsx"
        );
        const { default: ProductivityOverview } = await vite.ssrLoadModule(
            "/src/features/dashboard/components/ProductivityOverview.jsx"
        );
        const { default: TeamOverview } = await vite.ssrLoadModule(
            "/src/features/dashboard/components/TeamOverview.jsx"
        );
        const { default: ProjectCard } = await vite.ssrLoadModule(
            "/src/features/project/components/ProjectCard.jsx"
        );
        const { default: TaskRow } = await vite.ssrLoadModule(
            "/src/features/task/components/TaskRow.jsx"
        );
        const { default: Settings } = await vite.ssrLoadModule(
            "/src/pages/Settings.jsx"
        );

        const headerHtml = renderToStaticMarkup(
            React.createElement(DashboardHeader, {
                name: "Emma",
                onCreateProject: () => {},
            })
        );
        assert.match(headerHtml, /Good morning, Emma!/);
        assert.match(headerHtml, /Create Project/);

        const statsHtml = renderToStaticMarkup(
            React.createElement(StatsGrid, {
                loading: false,
                stats: {
                    activeProjects: 3,
                    totalProjects: 5,
                    completedProjects: 1,
                    upcomingDeadlines: 4,
                    overdueTasks: 1,
                    completedTasks: 8,
                    totalTasks: 12,
                },
            })
        );
        assert.match(statsHtml, /Total Projects/);
        assert.match(statsHtml, /Active Projects/);
        assert.match(statsHtml, /Completed Tasks/);
        assert.match(statsHtml, /Upcoming Deadlines/);
        assert.match(statsHtml, /1 overdue task/);

        const deadlinesHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(UpcomingDeadlines, {
                    loading: false,
                    deadlines: [
                        {
                            _id: "d1",
                            title: "Release v1.0",
                            projectName: "DevFlow",
                            dueDate: "2026-12-01",
                            isOverdue: true,
                        },
                    ],
                })
            )
        );
        assert.match(deadlinesHtml, /Release v1.0/);
        assert.match(deadlinesHtml, /Overdue/);

        const prodHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(ProductivityOverview, {
                    loading: false,
                    productivity: {
                        weeklyVelocity: [
                            { date: "2026-12-16", label: "Wed", created: 2, completed: 1 },
                        ],
                        taskStatusDistribution: {
                            Todo: 1,
                            "In Progress": 2,
                            Review: 1,
                            Done: 4,
                        },
                        overallProjectProgress: 68,
                        completionRate: 50,
                    },
                })
            )
        );
        assert.match(prodHtml, /Weekly Task Completion/);
        assert.match(prodHtml, /Task Status Distribution/);
        assert.match(prodHtml, /Overall Project Progress/);
        assert.match(prodHtml, /68%/);

        const teamHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(TeamOverview, {
                    loading: false,
                    team: {
                        workspaceName: "Core Team",
                        members: [
                            {
                                _id: "1",
                                name: "Alice",
                                email: "alice@example.com",
                                role: "Owner",
                            },
                        ],
                    },
                })
            )
        );
        assert.match(teamHtml, /Core Team/);
        assert.match(teamHtml, /Alice/);

        const projectHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(ProjectCard, {
                    project: {
                        _id: "p1",
                        name: "DevFlow",
                        description: "SaaS Workspace",
                        progress: 75,
                        status: "Active",
                        dueDate: "2026-12-31",
                        tasks: 4,
                        members: 2,
                    },
                })
            )
        );
        assert.match(projectHtml, /DevFlow/);
        assert.match(projectHtml, /75%/);

        const taskHtml = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                null,
                React.createElement(TaskRow, {
                    task: {
                        _id: "t1",
                        title: "Ship Phase 5",
                        description: "Add tests and CI",
                        priority: "high",
                        status: "In Progress",
                        dueDate: "2026-12-20",
                        project: { _id: "p1", name: "DevFlow" },
                        assignee: { _id: "u1", name: "Alice" },
                    },
                    onStatusChange: () => {},
                    onEdit: () => {},
                    onDelete: () => {},
                })
            )
        );
        assert.match(taskHtml, /Ship Phase 5/);
        assert.match(taskHtml, /high/);
        assert.match(taskHtml, /Alice/);

        const settingsHtml = renderToStaticMarkup(
            React.createElement(
                ThemeContext.Provider,
                {
                    value: {
                        theme: "light",
                        isDark: false,
                        setTheme: () => {},
                        toggleTheme: () => {},
                    },
                },
                React.createElement(
                    AuthContext.Provider,
                    {
                        value: {
                            user: {
                                _id: "u1",
                                name: "Alice",
                                email: "alice@example.com",
                                avatar: "",
                            },
                            updateUser: () => {},
                        },
                    },
                    React.createElement(Settings)
                )
            )
        );
        assert.match(settingsHtml, /Appearance/);
        assert.match(settingsHtml, /Profile Information/);
        assert.match(settingsHtml, /Update Password/);
    });
});
