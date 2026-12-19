import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Workspace from "./models/Workspace.js";
import Project from "./models/Project.js";
import Task from "./models/Task.js";
import Activity from "./models/Activity.js";
import { installMemoryStores } from "./utils/memoryStore.js";
import { seedDemoData } from "./utils/seedDemoData.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        const connected = await connectDB();

        if (!connected && process.env.NODE_ENV !== "production") {
            console.warn(
                "Running in local in-memory dev mode (demo login: emma@devflow.io / password123)"
            );
            installMemoryStores({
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
                    defaults: () => ({
                        readBy: [],
                        entityName: "",
                        workspace: null,
                    }),
                },
            });
            await seedDemoData();
        }

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error(error);
    }
};

startServer();
