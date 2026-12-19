import { Link } from "react-router-dom";
import TaskItem from "./TaskItem";
import DashboardPanel from "../../../components/common/DashboardPanel";

function TodayTasks({ tasks = [], loading = false }) {
    return (
        <DashboardPanel
            title="My Tasks"
            description="Active tasks prioritized by due date."
        >
            {loading ? (
                <p className="py-6 text-sm text-muted">Loading tasks...</p>
            ) : tasks.length === 0 ? (
                <div className="py-6 text-center">
                    <p className="text-sm text-muted">
                        No pending tasks right now.
                    </p>
                    <Link
                        to="/dashboard/tasks"
                        className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
                    >
                        Create a task
                    </Link>
                </div>
            ) : (
                <div className="space-y-3">
                    {tasks.map((task) => (
                        <TaskItem key={task._id} {...task} />
                    ))}
                    <div className="pt-2 text-right">
                        <Link
                            to="/dashboard/tasks"
                            className="text-sm font-medium text-primary hover:underline"
                        >
                            View all tasks →
                        </Link>
                    </div>
                </div>
            )}
        </DashboardPanel>
    );
}

export default TodayTasks;
