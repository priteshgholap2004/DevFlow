import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Activity from "../models/Activity.js";
import { syncProjectTaskStats } from "./syncProjectStats.js";

function offsetDays(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
}

export async function seedDemoData() {
    const existing = await User.findOne({ email: "emma@devflow.io" });
    if (existing) return;

    const hashedPassword = await bcrypt.hash("password123", 10);

    const emma = await User.create({
        name: "Emma",
        email: "emma@devflow.io",
        password: hashedPassword,
    });

    const alex = await User.create({
        name: "Alex Rivera",
        email: "alex@devflow.io",
        password: hashedPassword,
    });

    const maya = await User.create({
        name: "Maya Lin",
        email: "maya@devflow.io",
        password: hashedPassword,
    });

    const workspace = await Workspace.create({
        name: "Product & Engineering",
        description: "Primary DevFlow product delivery workspace.",
        owner: emma._id,
        members: [
            { user: emma._id, role: "Owner" },
            { user: alex._id, role: "Admin" },
            { user: maya._id, role: "Member" },
        ],
    });

    const p1 = await Project.create({
        name: "DevFlow Web App",
        description: "Modern workspace dashboard, Kanban board, and analytics.",
        owner: emma._id,
        workspace: workspace._id,
        status: "Active",
        dueDate: offsetDays(10),
        members: 3,
    });

    const p2 = await Project.create({
        name: "Mobile Companion App",
        description: "iOS and Android task notifications and quick capture.",
        owner: emma._id,
        workspace: workspace._id,
        status: "Review",
        dueDate: offsetDays(5),
        members: 3,
    });

    const p3 = await Project.create({
        name: "API Gateway v2",
        description: "Rate limiting, security headers, and unified search.",
        owner: emma._id,
        workspace: workspace._id,
        status: "Completed",
        dueDate: offsetDays(-2),
        members: 2,
    });

    const sampleTasks = [
        {
            title: "Finalize Q4 release checklist",
            description: "Review security headers and production env config.",
            project: p1._id,
            owner: emma._id,
            workspace: workspace._id,
            assignee: emma._id,
            status: "In Progress",
            priority: "high",
            dueDate: offsetDays(-1),
            createdAt: offsetDays(-3),
            updatedAt: offsetDays(-1),
        },
        {
            title: "Design Kanban column filters",
            description: "Add priority and assignee quick filters.",
            project: p1._id,
            owner: emma._id,
            workspace: workspace._id,
            assignee: maya._id,
            status: "Review",
            priority: "medium",
            dueDate: offsetDays(2),
            createdAt: offsetDays(-2),
            updatedAt: offsetDays(0),
        },
        {
            title: "Implement push notification tokens",
            description: "Register device tokens on login.",
            project: p2._id,
            owner: emma._id,
            workspace: workspace._id,
            assignee: alex._id,
            status: "Todo",
            priority: "high",
            dueDate: offsetDays(3),
            createdAt: offsetDays(-1),
            updatedAt: offsetDays(-1),
        },
        {
            title: "Audit responsive mobile drawer",
            description: "Test sidebar and modals at 375px width.",
            project: p1._id,
            owner: emma._id,
            workspace: workspace._id,
            assignee: emma._id,
            status: "Done",
            priority: "medium",
            dueDate: offsetDays(-1),
            createdAt: offsetDays(-4),
            updatedAt: offsetDays(0),
        },
        {
            title: "Configure CORS allowlist",
            description: "Lock down production frontend origins.",
            project: p3._id,
            owner: emma._id,
            workspace: workspace._id,
            assignee: alex._id,
            status: "Done",
            priority: "high",
            dueDate: offsetDays(-3),
            createdAt: offsetDays(-5),
            updatedAt: offsetDays(-2),
        },
        {
            title: "Write API integration tests",
            description: "Cover auth, projects, tasks, and workspaces.",
            project: p3._id,
            owner: emma._id,
            workspace: workspace._id,
            assignee: emma._id,
            status: "Done",
            priority: "low",
            dueDate: offsetDays(-2),
            createdAt: offsetDays(-4),
            updatedAt: offsetDays(-1),
        },
    ];

    for (const t of sampleTasks) {
        await Task.create(t);
    }

    await Promise.all([
        syncProjectTaskStats(p1._id),
        syncProjectTaskStats(p2._id),
        syncProjectTaskStats(p3._id),
    ]);

    await Activity.create({
        user: emma._id,
        workspace: workspace._id,
        action: "completed",
        entityType: "task",
        entityName: "Audit responsive mobile drawer",
        message: 'Completed task "Audit responsive mobile drawer"',
        createdAt: offsetDays(0),
    });

    await Activity.create({
        user: alex._id,
        workspace: workspace._id,
        action: "updated",
        entityType: "project",
        entityName: "Mobile Companion App",
        message: 'Moved "Mobile Companion App" to Review',
        createdAt: offsetDays(-1),
    });

    await Activity.create({
        user: emma._id,
        workspace: workspace._id,
        action: "invited",
        entityType: "member",
        entityName: "Maya Lin",
        message: 'Added Maya Lin (Member) to "Product & Engineering"',
        createdAt: offsetDays(-2),
    });
}
