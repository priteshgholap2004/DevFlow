import { useEffect, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../../components/ui/Button";
import SearchBar from "../../../components/ui/SearchBar";
import { getProjects } from "../../../api/projectApi";
import {
    createTask,
    deleteTask,
    getTasks,
    updateTask,
} from "../../../api/taskApi";
import { TASK_PRIORITIES, TASK_STATUSES } from "../constants/taskOptions";
import TaskRow from "../components/TaskRow";
import TaskBoard from "../components/TaskBoard";
import TaskModal from "../components/TaskModal";
import TaskDeleteModal from "../components/TaskDeleteModal";
import { useWorkspace } from "../../../hooks/useWorkspace";

function TasksPage() {
    const { activeWorkspace } = useWorkspace();
    const activeWorkspaceId = activeWorkspace?._id;
    const workspaceMembers = activeWorkspace?.members || [];
    const [tasks, setTasks] = useState([]);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [priorityFilter, setPriorityFilter] = useState("all");
    const [projectFilter, setProjectFilter] = useState("all");
    const [viewMode, setViewMode] = useState("list");

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskToDelete, setTaskToDelete] = useState(null);

    const refreshTasks = async () => {
        const response = await getTasks(
            activeWorkspaceId ? { workspaceId: activeWorkspaceId } : {}
        );
        setTasks(response.data.data);
        setError("");
    };

    useEffect(() => {
        let ignore = false;

        const loadInitialData = async () => {
            try {
                const [tasksRes, projectsRes] = await Promise.all([
                    getTasks(
                        activeWorkspaceId
                            ? { workspaceId: activeWorkspaceId }
                            : {}
                    ),
                    getProjects(activeWorkspaceId),
                ]);
                if (!ignore) {
                    setTasks(tasksRes.data.data);
                    setProjects(projectsRes.data.data);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message || "Failed to load tasks."
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadInitialData();

        return () => {
            ignore = true;
        };
    }, [activeWorkspaceId]);

    const handleSaveTask = async (taskData, taskId) => {
        if (taskId) {
            await updateTask(taskId, taskData);
        } else {
            await createTask(taskData);
        }
        await refreshTasks();
    };

    const handleStatusChange = async (taskId, nextStatus) => {
        try {
            await updateTask(taskId, { status: nextStatus });
            await refreshTasks();
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to update task status."
            );
        }
    };

    const handleDeleteConfirm = async () => {
        if (!taskToDelete) return;

        try {
            await deleteTask(taskToDelete._id);
            await refreshTasks();
            setTaskToDelete(null);
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to delete task."
            );
        }
    };

    const filteredTasks = tasks.filter((task) => {
        const query = search.toLowerCase();
        const matchesSearch =
            task.title.toLowerCase().includes(query) ||
            (task.description || "").toLowerCase().includes(query);

        const matchesStatus =
            statusFilter === "all" || task.status === statusFilter;

        const matchesPriority =
            priorityFilter === "all" || task.priority === priorityFilter;

        const matchesProject =
            projectFilter === "all" || task.project?._id === projectFilter;

        return (
            matchesSearch &&
            matchesStatus &&
            matchesPriority &&
            matchesProject
        );
    });

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-text">Tasks</h1>
                    <p className="mt-2 text-muted">
                        Create, prioritize, and track tasks across all your projects.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="inline-flex rounded-full border border-border bg-elevated/80 p-1">
                        <button
                            type="button"
                            onClick={() => setViewMode("list")}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                                viewMode === "list"
                                    ? "bg-surface text-text shadow-sm"
                                    : "text-muted hover:text-text"
                            }`}
                        >
                            <List size={15} />
                            List
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("board")}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                                viewMode === "board"
                                    ? "bg-surface text-text shadow-sm"
                                    : "text-muted hover:text-text"
                            }`}
                        >
                            <LayoutGrid size={15} />
                            Board
                        </button>
                    </div>

                    <Button
                        onClick={() => {
                            setSelectedTask(null);
                            setIsTaskModalOpen(true);
                        }}
                        disabled={projects.length === 0}
                    >
                        New Task
                    </Button>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            {!loading && projects.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center shadow-card">
                    <p className="text-base font-medium text-text">
                        Create a project before adding tasks
                    </p>
                    <p className="mt-1 text-sm text-muted">
                        Every task belongs to a project so progress can be tracked automatically.
                    </p>
                    <Link
                        to="/dashboard/projects"
                        className="mt-5 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover"
                    >
                        Go to Projects
                    </Link>
                </div>
            )}

            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
                <div className="flex-1">
                    <SearchBar
                        placeholder="Search tasks..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="max-w-none"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value={projectFilter}
                        onChange={(e) => setProjectFilter(e.target.value)}
                        className="rounded-full border border-border bg-elevated/80 px-4 py-2 text-xs font-medium text-text outline-none transition focus:border-primary sm:text-sm"
                    >
                        <option value="all">All Projects</option>
                        {projects.map((project) => (
                            <option key={project._id} value={project._id}>
                                {project.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-full border border-border bg-elevated/80 px-4 py-2 text-xs font-medium text-text outline-none transition focus:border-primary sm:text-sm"
                    >
                        <option value="all">All Status</option>
                        {TASK_STATUSES.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                                {statusOption}
                            </option>
                        ))}
                    </select>

                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className="rounded-full border border-border bg-elevated/80 px-4 py-2 text-xs font-medium text-text capitalize outline-none transition focus:border-primary sm:text-sm"
                    >
                        <option value="all">All Priority</option>
                        {TASK_PRIORITIES.map((priorityOption) => (
                            <option
                                key={priorityOption}
                                value={priorityOption}
                                className="capitalize"
                            >
                                {priorityOption}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center text-muted shadow-card">
                    Loading tasks...
                </div>
            ) : filteredTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
                    <h2 className="text-xl font-semibold text-text">
                        No tasks found
                    </h2>
                    <p className="mt-2 max-w-md text-sm text-muted">
                        Try adjusting your filters or create a new task to get started.
                    </p>
                    <Button
                        className="mt-6"
                        variant="secondary"
                        onClick={() => {
                            setSearch("");
                            setStatusFilter("all");
                            setPriorityFilter("all");
                            setProjectFilter("all");
                        }}
                    >
                        Clear Filters
                    </Button>
                </div>
            ) : viewMode === "board" ? (
                <TaskBoard
                    tasks={filteredTasks}
                    onStatusChange={handleStatusChange}
                    onEdit={(task) => {
                        setSelectedTask(task);
                        setIsTaskModalOpen(true);
                    }}
                    onDelete={setTaskToDelete}
                />
            ) : (
                <div className="space-y-4">
                    {filteredTasks.map((task) => (
                        <TaskRow
                            key={task._id}
                            task={task}
                            onStatusChange={handleStatusChange}
                            onEdit={(item) => {
                                setSelectedTask(item);
                                setIsTaskModalOpen(true);
                            }}
                            onDelete={setTaskToDelete}
                        />
                    ))}
                </div>
            )}

            <TaskModal
                open={isTaskModalOpen}
                onClose={() => {
                    setIsTaskModalOpen(false);
                    setSelectedTask(null);
                }}
                onSaveTask={handleSaveTask}
                selectedTask={selectedTask}
                projects={projects}
                members={workspaceMembers}
            />

            <TaskDeleteModal
                open={Boolean(taskToDelete)}
                task={taskToDelete}
                onClose={() => setTaskToDelete(null)}
                onConfirm={handleDeleteConfirm}
            />
        </div>
    );
}

export default TasksPage;
