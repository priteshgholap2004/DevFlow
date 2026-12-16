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
        const { default: StatsGrid } = await vite.ssrLoadModule(
            "/src/features/dashboard/components/StatsGrid.jsx"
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

        const statsHtml = renderToStaticMarkup(
            React.createElement(StatsGrid, {
                loading: false,
                stats: {
                    activeProjects: 3,
                    totalProjects: 5,
                    tasksDue: 4,
                    highPriorityPending: 2,
                    completedTasks: 8,
                    totalTasks: 12,
                    completedProjects: 1,
                },
            })
        );
        assert.match(statsHtml, /Active Projects/);
        assert.match(statsHtml, /5 total projects/);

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
