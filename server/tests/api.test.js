import assert from "node:assert/strict";
import test, { after, before, beforeEach, describe } from "node:test";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Activity from "../models/Activity.js";
import { createApp } from "../app.js";
import { installMemoryStores } from "../utils/memoryStore.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "devflow_test_secret_key";

const memory = installMemoryStores({
    users: {
        model: User,
        defaults: (d) => ({
            avatar: "",
            email: d.email?.toLowerCase().trim(),
        }),
    },
    workspaces: {
        model: Workspace,
        defaults: () => ({ description: "", members: [] }),
    },
    projects: {
        model: Project,
        defaults: () => ({
            status: "Active",
            progress: 0,
            tasks: 0,
            members: 0,
            workspace: null,
        }),
    },
    tasks: {
        model: Task,
        defaults: () => ({
            description: "",
            status: "Todo",
            priority: "medium",
            assignee: null,
            workspace: null,
        }),
    },
    activities: {
        model: Activity,
        defaults: () => ({ readBy: [], entityName: "", workspace: null }),
    },
});

let server;
let baseUrl;

async function apiRequest(method, route, { token, body, headers = {} } = {}) {
    const reqHeaders = { "Content-Type": "application/json", ...headers };
    if (token) reqHeaders.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${route}`, {
        method,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, headers: res.headers, data };
}

async function createTestUser(name, email, password = "password123") {
    const res = await apiRequest("POST", "/api/auth/register", {
        body: { name, email, password },
    });
    assert.equal(res.status, 201);
    return { user: res.data.data, token: res.data.token };
}

before(async () => {
    const app = createApp({
        allowedOrigins: ["http://localhost:5173"],
        enableRateLimit: false,
    });
    await new Promise((resolve) => {
        server = app.listen(0, () => {
            const { port } = server.address();
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

beforeEach(() => {
    memory.resetAll();
});

after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
});

describe("Security, Health & CORS", () => {
    test("sets security headers and exposes /api/health", async () => {
        const res = await apiRequest("GET", "/api/health");
        assert.equal(res.status, 200);
        assert.equal(res.data.status, "ok");
        assert.equal(res.headers.get("x-content-type-options"), "nosniff");
        assert.equal(res.headers.get("x-frame-options"), "DENY");
        assert.equal(res.headers.get("x-powered-by"), null);
    });

    test("blocks disallowed CORS origins and permits allowed origins", async () => {
        const blocked = await apiRequest("GET", "/api/health", {
            headers: { Origin: "https://evil.example.com" },
        });
        assert.equal(blocked.status, 403);

        const allowed = await apiRequest("GET", "/api/health", {
            headers: { Origin: "http://localhost:5173" },
        });
        assert.equal(allowed.status, 200);
        assert.equal(
            allowed.headers.get("access-control-allow-origin"),
            "http://localhost:5173"
        );
    });

    test("returns JSON 404 for unknown routes", async () => {
        const res = await apiRequest("GET", "/api/does-not-exist");
        assert.equal(res.status, 404);
        assert.equal(res.data.success, false);
    });

    test("enforces rate limiting on auth endpoints when enabled", async () => {
        const limitedApp = createApp({
            allowedOrigins: ["http://localhost:5173"],
            enableRateLimit: true,
            authRateLimitMax: 2,
            apiRateLimitMax: 100,
        });
        const limitedServer = await new Promise((resolve) => {
            const s = limitedApp.listen(0, () => resolve(s));
        });
        const { port } = limitedServer.address();
        const url = `http://127.0.0.1:${port}/api/auth/login`;

        try {
            const opts = {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: "a@b.com", password: "wrong" }),
            };
            const first = await fetch(url, opts);
            const second = await fetch(url, opts);
            const third = await fetch(url, opts);

            assert.equal(first.status, 400);
            assert.equal(second.status, 400);
            assert.equal(third.status, 429);
        } finally {
            await new Promise((resolve) => limitedServer.close(resolve));
        }
    });
});

describe("Auth & Settings APIs", () => {
    test("validates password length, duplicate emails, and protects /me", async () => {
        const shortPass = await apiRequest("POST", "/api/auth/register", {
            body: { name: "Test", email: "t@example.com", password: "123" },
        });
        assert.equal(shortPass.status, 400);

        const { token } = await createTestUser("Alice", "alice@example.com");

        const dup = await apiRequest("POST", "/api/auth/register", {
            body: {
                name: "Alice2",
                email: "ALICE@example.com",
                password: "password123",
            },
        });
        assert.equal(dup.status, 400);

        const unauth = await apiRequest("GET", "/api/auth/me");
        assert.equal(unauth.status, 401);

        const me = await apiRequest("GET", "/api/auth/me", { token });
        assert.equal(me.status, 200);
        assert.equal(me.data.data.email, "alice@example.com");
    });

    test("updates user profile and password", async () => {
        const { token } = await createTestUser("Alice", "alice@example.com");

        const profileRes = await apiRequest("PUT", "/api/auth/profile", {
            token,
            body: { name: "Alice Updated", avatar: "https://example.com/a.png" },
        });
        assert.equal(profileRes.status, 200);
        assert.equal(profileRes.data.data.name, "Alice Updated");

        const badPass = await apiRequest("PUT", "/api/auth/password", {
            token,
            body: { currentPassword: "wrong", newPassword: "newpassword123" },
        });
        assert.equal(badPass.status, 400);

        const goodPass = await apiRequest("PUT", "/api/auth/password", {
            token,
            body: {
                currentPassword: "password123",
                newPassword: "newpassword123",
            },
        });
        assert.equal(goodPass.status, 200);

        const loginRes = await apiRequest("POST", "/api/auth/login", {
            body: { email: "alice@example.com", password: "newpassword123" },
        });
        assert.equal(loginRes.status, 200);
    });
});

describe("Workspaces, Projects, Tasks, Analytics & Search", () => {
    test("manages workspaces and member roles with owner permissions", async () => {
        const alice = await createTestUser("Alice", "alice@example.com");
        const bob = await createTestUser("Bob", "bob@example.com");

        const list = await apiRequest("GET", "/api/workspaces", {
            token: alice.token,
        });
        assert.equal(list.status, 200);
        assert.equal(list.data.data.length, 1);

        const created = await apiRequest("POST", "/api/workspaces", {
            token: alice.token,
            body: { name: "Core Engineering" },
        });
        assert.equal(created.status, 201);
        const wsId = created.data.data._id;

        const invited = await apiRequest("POST", `/api/workspaces/${wsId}/members`, {
            token: alice.token,
            body: { email: "bob@example.com", role: "Member" },
        });
        assert.equal(invited.status, 200);
        assert.equal(invited.data.data.members.length, 2);

        const forbiddenRoleChange = await apiRequest(
            "PUT",
            `/api/workspaces/${wsId}/members/${bob.user._id}`,
            { token: bob.token, body: { role: "Admin" } }
        );
        assert.equal(forbiddenRoleChange.status, 403);

        const roleChange = await apiRequest(
            "PUT",
            `/api/workspaces/${wsId}/members/${bob.user._id}`,
            { token: alice.token, body: { role: "Admin" } }
        );
        assert.equal(roleChange.status, 200);

        const removed = await apiRequest(
            "DELETE",
            `/api/workspaces/${wsId}/members/${bob.user._id}`,
            { token: alice.token }
        );
        assert.equal(removed.status, 200);
        assert.equal(removed.data.data.members.length, 1);
    });

    test("syncs project progress from tasks, tracks analytics/activity, and cascades delete", async () => {
        const alice = await createTestUser("Alice", "alice@example.com");
        const bob = await createTestUser("Bob", "bob@example.com");

        const projRes = await apiRequest("POST", "/api/projects", {
            token: alice.token,
            body: {
                name: "DevFlow Engine",
                description: "Core API",
                dueDate: "2026-12-31",
                owner: bob.user._id, // must be ignored
            },
        });
        assert.equal(projRes.status, 201);
        assert.equal(
            projRes.data.data.owner.toString(),
            alice.user._id.toString()
        );
        const pid = projRes.data.data._id;

        const badId = await apiRequest("GET", "/api/projects/invalid-id", {
            token: alice.token,
        });
        assert.equal(badId.status, 400);

        const otherUserGet = await apiRequest("GET", `/api/projects/${pid}`, {
            token: bob.token,
        });
        assert.equal(otherUserGet.status, 404);

        const t1 = await apiRequest("POST", "/api/tasks", {
            token: alice.token,
            body: {
                title: "Build router",
                project: pid,
                priority: "high",
                dueDate: "2026-12-20",
            },
        });
        assert.equal(t1.status, 201);

        const t2 = await apiRequest("POST", "/api/tasks", {
            token: alice.token,
            body: {
                title: "Add tests",
                project: pid,
                priority: "medium",
                dueDate: "2026-12-25",
            },
        });
        assert.equal(t2.status, 201);

        await apiRequest("PUT", `/api/tasks/${t1.data.data._id}`, {
            token: alice.token,
            body: { status: "Done" },
        });

        const updatedProj = await apiRequest("GET", `/api/projects/${pid}`, {
            token: alice.token,
        });
        assert.equal(updatedProj.data.data.tasks, 2);
        assert.equal(updatedProj.data.data.progress, 50);

        const searchRes = await apiRequest("GET", "/api/search?q=router", {
            token: alice.token,
        });
        assert.equal(searchRes.data.data.tasks.length, 1);

        const analyticsRes = await apiRequest("GET", "/api/analytics", {
            token: alice.token,
        });
        assert.equal(analyticsRes.data.data.summary.completionRate, 50);
        assert.equal(analyticsRes.data.data.velocity.length, 7);

        const actRes = await apiRequest("GET", "/api/activities", {
            token: alice.token,
        });
        assert.ok(actRes.data.unreadCount >= 4);

        await apiRequest("PATCH", "/api/activities/read-all", {
            token: alice.token,
        });
        const actAfter = await apiRequest("GET", "/api/activities", {
            token: alice.token,
        });
        assert.equal(actAfter.data.unreadCount, 0);

        const dashRes = await apiRequest("GET", "/api/dashboard/summary", {
            token: alice.token,
        });
        assert.equal(dashRes.data.data.stats.totalProjects, 1);
        assert.equal(dashRes.data.data.stats.completedTasks, 1);
        assert.ok(Array.isArray(dashRes.data.data.upcomingDeadlines));
        assert.equal(dashRes.data.data.productivity.overallProjectProgress, 50);
        assert.equal(dashRes.data.data.productivity.weeklyVelocity.length, 7);

        const delProj = await apiRequest("DELETE", `/api/projects/${pid}`, {
            token: alice.token,
        });
        assert.equal(delProj.status, 200);

        const tasksAfter = await apiRequest("GET", "/api/tasks", {
            token: alice.token,
        });
        assert.equal(tasksAfter.data.count, 0);
    });

    test("shares workspace projects/tasks with members, supports assignees and activity pagination", async () => {
        const alice = await createTestUser("Alice", "alice@example.com");
        const bob = await createTestUser("Bob", "bob@example.com");

        const wsRes = await apiRequest("POST", "/api/workspaces", {
            token: alice.token,
            body: { name: "Shared Workspace" },
        });
        const wsId = wsRes.data.data._id;

        await apiRequest("POST", `/api/workspaces/${wsId}/members`, {
            token: alice.token,
            body: { email: "bob@example.com", role: "Member" },
        });

        const projRes = await apiRequest("POST", "/api/projects", {
            token: alice.token,
            body: {
                name: "Shared App",
                description: "Workspace project",
                dueDate: "2026-12-31",
                workspace: wsId,
            },
        });
        assert.equal(projRes.status, 201);
        const pid = projRes.data.data._id;

        const bobProjects = await apiRequest(
            "GET",
            `/api/projects?workspaceId=${wsId}`,
            { token: bob.token }
        );
        assert.equal(bobProjects.status, 200);
        assert.equal(bobProjects.data.count, 1);

        const taskRes = await apiRequest("POST", "/api/tasks", {
            token: bob.token,
            body: {
                title: "Assigned Task",
                project: pid,
                assignee: alice.user._id,
                dueDate: "2026-12-28",
            },
        });
        assert.equal(taskRes.status, 201);
        assert.equal(taskRes.data.data.assignee.name, "Alice");

        const pagedAct = await apiRequest(
            "GET",
            "/api/activities?page=1&limit=2",
            { token: alice.token }
        );
        assert.equal(pagedAct.status, 200);
        assert.equal(pagedAct.data.count, 2);
        assert.ok(pagedAct.data.pagination.hasMore);
    });
});
