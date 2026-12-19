import { installMemoryStores } from "./memoryStore.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Activity from "../models/Activity.js";
import AuthChallenge from "../models/AuthChallenge.js";
import Invitation from "../models/Invitation.js";
import Notification from "../models/Notification.js";
import TimeEntry from "../models/TimeEntry.js";
import Sprint from "../models/Sprint.js";
import DeveloperResource from "../models/DeveloperResource.js";
import GitHubConnection from "../models/GitHubConnection.js";
import GitHubRepository from "../models/GitHubRepository.js";

export function installDemoStores() {
    return installMemoryStores({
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
        challenges: { model: AuthChallenge, defaults: () => ({}) },
        invitations: { model: Invitation, defaults: () => ({ state: "pending" }) },
        notifications: { model: Notification, defaults: () => ({ readAt: null }) },
        timeEntries: { model: TimeEntry, defaults: () => ({ stoppedAt: null }) },
        sprints: { model: Sprint, defaults: () => ({ state: "planned" }) },
        developerResources: { model: DeveloperResource, defaults: () => ({}) },
        gitHubConnections: { model: GitHubConnection, defaults: () => ({}) },
        gitHubRepositories: { model: GitHubRepository, defaults: () => ({}) },
        activities: {
            model: Activity,
            defaults: () => ({
                readBy: [],
                entityName: "",
                workspace: null,
            }),
        },
    });
}
