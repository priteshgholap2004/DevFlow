import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { readRuntimeConfig } from "./config/runtime.js";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Workspace from "./models/Workspace.js";
import Project from "./models/Project.js";
import Task from "./models/Task.js";
import Activity from "./models/Activity.js";
import AuthChallenge from "./models/AuthChallenge.js";
import Invitation from "./models/Invitation.js";
import Notification from "./models/Notification.js";
import TimeEntry from "./models/TimeEntry.js";
import Sprint from "./models/Sprint.js";
import DeveloperResource from "./models/DeveloperResource.js";
import GitHubConnection from "./models/GitHubConnection.js";
import GitHubRepository from "./models/GitHubRepository.js";
import { configureGitHub } from "./utils/githubProvider.js";
import { configureMailRelay } from "./utils/mailRelay.js";
import { installDemoStores } from "./utils/installDemoStores.js";
import { seedDemoData } from "./utils/seedDemoData.js";

dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)), quiet: true });

const startServer = async () => {
    try {
        let config;
        let sendMail;
        let gitHub;
        try {
            config = readRuntimeConfig(process.env);
            if (!config.demo) sendMail = configureMailRelay(process.env);
            gitHub = configureGitHub(process.env, config);
        } catch (error) {
            console.error(error.message);
            process.exitCode = 1;
            return;
        }
        const { port, production, demo, allowedOrigins, trustProxy, invitationOrigin } = config;
        const isReady = demo ? () => true : await connectDB(process.env.MONGODB_URI, production);

        if (demo) {
            console.warn("Running in explicit in-memory demo mode.");
            installDemoStores();
            await seedDemoData();
        } else {
            await Promise.all([
                User, Workspace, Project, Task, Activity, AuthChallenge, Invitation, Notification, TimeEntry, Sprint, DeveloperResource,
                GitHubConnection, GitHubRepository,
            ].map((model) => model.init()));
        }

        const app = createApp({ allowedOrigins, demo, trustProxy, isReady, sendMail, invitationOrigin, gitHub });
        const listener = app.listen(port, demo ? "127.0.0.1" : undefined, () => {
            console.log(`Server running on port ${port}`);
        });
        listener.on("error", async () => {
            console.error("Could not listen on the configured port.");
            process.exitCode = 1;
            await mongoose.disconnect();
        });
    } catch {
        console.error("Server startup failed. Check MongoDB connectivity and transaction support.");
        process.exitCode = 1;
        await mongoose.disconnect();
    }
};

startServer();
