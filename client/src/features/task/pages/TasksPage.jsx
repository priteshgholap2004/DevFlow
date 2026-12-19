import PageHeader from "../../../components/common/PageHeader";
import { useEffect, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../../components/ui/Button";
import SearchBar from "../../../components/ui/SearchBar";
import { getProjects } from "../../../api/projectApi";
import {
    bulkUpdateTasks,
    createTask,
    moveTask,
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
    const [tasks, setTasks] = useState([]);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [priorityFilter, setPriorityFilter] = useState("all");
    const [projectFilter, setProjectFilter] = useState("all");
    const [assigneeFilter, setAssigneeFilter] = useState("all");
    const [viewMode, setViewMode] = useState("list");
    const [mine, setMine] = useState(false);
    const [moving, setMoving] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [bulkStatus, setBulkStatus] = useState("");
    const [bulkPriority, setBulkPriority] = useState("");
    const [bulkResult, setBulkResult] = useState([]);

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskToDelete, setTaskToDelete] = useState(null);

    const refreshTasks = async () => {
        const response = await getTasks({ workspaceId: activeWorkspaceId, mine: mine || undefined });
        setTasks(response.data.data);
        setError("");
    };

    useEffect(() => {
        let ignore = false;

        const loadInitialData = async () => {
            try {
                const [tasksRes, projectsRes] = await Promise.all([
                    getTasks({ workspaceId: activeWorkspaceId, mine: mine || undefined }),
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
    }, [activeWorkspaceId, mine]);

    const handleSaveTask = async (taskData, taskId) => {
        if (taskId) {
            await updateTask(taskId, taskData);
        } else {
            await createTask(taskData);
        }
        await refreshTasks();
    };

    const handleStatusChange = async (taskId, nextStatus, before = null) => {
        setMoving(true);
        try {
            await moveTask(taskId, nextStatus, before);
            await refreshTasks();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to move task. The prior order was kept.");
        } finally {
            setMoving(false);
        }
    };

    async function applyBulk(event) {
        event.preventDefault();
        setMoving(true);
        try {
            const ids = selectedIds.filter((id) => tasks.some((task) => task._id === id));
            const { data } = await bulkUpdateTasks(ids, {
                ...(bulkStatus ? { status: bulkStatus } : {}),
                ...(bulkPriority ? { priority: bulkPriority } : {}),
            });
            setBulkResult(data.data);
            setSelectedIds(data.data.filter((item) => !item.success).map(({ id }) => id));
            await refreshTasks();
        } catch (err) {
            setError(err.response?.data?.message || "Bulk update failed.");
        } finally {
            setMoving(false);
        }
    }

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

    const assignees = [...new Map(tasks.filter((task) => task.assignee?._id)
        .map((task) => [task.assignee._id, task.assignee])).values()];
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
            matchesProject &&
            (assigneeFilter === "all" || (task.assignee?._id ?? "unassigned") === assigneeFilter)
        );
    });

    return (
        <div className="app-page">
            <PageHeader title={mine ? "My Tasks" : "Tasks"} description="Prioritize work, assign tasks, and update status.">
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" aria-pressed={mine} onClick={() => { setMine(!mine); setSelectedIds([]); setAssigneeFilter("all"); }}>
                        {mine ? "Show all tasks" : "My Tasks"}
                    </Button>
                    <div className="inline-flex rounded-lg border border-border bg-elevated p-1">
                        <button
                            type="button"
                            onClick={() => setViewMode("list")}
                            aria-pressed={viewMode === "list"}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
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
                            aria-pressed={viewMode === "board"}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition sm:text-sm ${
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
                        disabled={projects.length === 0 || Boolean(activeWorkspace?.archivedAt)}
                    >
                        New Task
                    </Button>
                </div>
            </PageHeader>

            {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            {!loading && projects.length === 0 && (
                <div className="rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center shadow-card">
                    <p className="text-base font-medium text-text">
                        Create a project before adding tasks
                    </p>
                    <p className="mt-1 text-sm text-muted">
                        Every task belongs to a project so progress can be tracked automatically.
                    </p>
                    <Link
                        to="/dashboard/projects"
                        className="mt-5 inline-flex items-center justify-center rounded-xl bg-action px-5 py-2.5 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover"
                    >
                        Go to Projects
                    </Link>
                </div>
            )}

            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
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
                        aria-label="Filter by project"
                        value={projectFilter}
                        onChange={(e) => setProjectFilter(e.target.value)}
                        className="field w-full sm:w-auto"
                    >
                        <option value="all">All Projects</option>
                        {projects.map((project) => (
                            <option key={project._id} value={project._id}>
                                {project.name}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="field w-full sm:w-auto"
                    >
                        <option value="all">All Status</option>
                        {TASK_STATUSES.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                                {statusOption}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by priority"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className="field w-full sm:w-auto"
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
                    <select className="field w-full sm:w-auto" aria-label="Filter by assignee" value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}>
                        <option value="all">All assignees</option>
                        <option value="unassigned">Unassigned</option>
                        {assignees.map(({ _id, name }) => <option key={_id} value={_id}>{name}</option>)}
                    </select>
                </div>
            </div>

            {viewMode === "list" && !activeWorkspace?.archivedAt && selectedIds.length > 0 && <form onSubmit={applyBulk} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
                <span className="text-sm">{selectedIds.length} selected</span>
                <label className="sr-only" htmlFor="bulk-status">Bulk status</label>
                <select id="bulk-status" className="field" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
                    <option value="">Keep status</option>{TASK_STATUSES.map((value) => <option key={value}>{value}</option>)}
                </select>
                <label className="sr-only" htmlFor="bulk-priority">Bulk priority</label>
                <select id="bulk-priority" className="field" value={bulkPriority} onChange={(e) => setBulkPriority(e.target.value)}>
                    <option value="">Keep priority</option>{TASK_PRIORITIES.map((value) => <option key={value}>{value}</option>)}
                </select>
                <Button type="submit" disabled={moving || (!bulkStatus && !bulkPriority)}>Apply changes</Button>
                <Button variant="secondary" onClick={() => setSelectedIds([])}>Clear selection</Button>
            </form>}
            {bulkResult.length > 0 && <div role="status" className="rounded-lg border border-border bg-card p-3 text-sm">
                {bulkResult.filter((entry) => entry.success).length} tasks updated.
                {bulkResult.filter((entry) => !entry.success).map((entry) => <p key={entry.id} className="text-danger">
                    {tasks.find((task) => task._id === entry.id)?.title ?? "Task"}: {entry.message}
                </p>)}
            </div>}
            {loading ? (
                <div className="rounded-xl border border-border bg-card px-6 py-16 text-center text-muted shadow-card">
                    Loading tasks...
                </div>
            ) : filteredTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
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
                            setAssigneeFilter("all");
                        }}
                    >
                        Clear Filters
                    </Button>
                </div>
            ) : viewMode === "board" ? (
                <TaskBoard
                    tasks={filteredTasks}
                    onStatusChange={handleStatusChange}
                    onMove={handleStatusChange}
                    moving={moving}
                    readOnly={Boolean(activeWorkspace?.archivedAt)}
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
                            readOnly={Boolean(activeWorkspace?.archivedAt)}
                            selection={!activeWorkspace?.archivedAt && { checked: selectedIds.includes(task._id), onChange: (event) => setSelectedIds((previous) => event.target.checked
                                ? (previous.length < 50 ? [...previous, task._id] : previous)
                                : previous.filter((id) => id !== task._id)) }}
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
