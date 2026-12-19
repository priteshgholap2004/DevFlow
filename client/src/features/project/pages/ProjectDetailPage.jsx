import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CheckSquare, Plus } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import Button from "../../../components/ui/Button";
import DashboardPanel from "../../../components/common/DashboardPanel";
import { getProjectById } from "../../../api/projectApi";
import {
    createTask,
    deleteTask,
    getTasksByProject,
    updateTask,
} from "../../../api/taskApi";
import { cn, formatDueDate } from "../../../lib/utils";
import TaskRow from "../../task/components/TaskRow";
import TaskModal from "../../task/components/TaskModal";
import TaskDeleteModal from "../../task/components/TaskDeleteModal";
import ProjectAiAssistant from "../../ai/ProjectAiAssistant";
import ProjectPlanning from "../components/ProjectPlanning";

const statusStyles = {
    Active: "bg-success/12 text-success",
    Review: "bg-warning/15 text-warning",
    Completed: "bg-primary/12 text-primary",
};

function ProjectDetailPage() {
    const { id } = useParams();


    const [project, setProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskToDelete, setTaskToDelete] = useState(null);

    const refreshData = async () => {
        const [projectRes, tasksRes] = await Promise.all([
            getProjectById(id),
            getTasksByProject(id),
        ]);
        setProject(projectRes.data.data);
        setTasks(tasksRes.data.data);
        setError("");
    };

    useEffect(() => {
        let ignore = false;

        const loadProjectDetails = async () => {
            try {
                const [projectRes, tasksRes] = await Promise.all([
                    getProjectById(id),
                    getTasksByProject(id),
                ]);

                if (!ignore) {
                    setProject(projectRes.data.data);
                    setTasks(tasksRes.data.data);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                            "Failed to load project details."
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadProjectDetails();

        return () => {
            ignore = true;
        };
    }, [id]);

    const handleSaveTask = async (taskData, taskId) => {
        if (taskId) {
            await updateTask(taskId, taskData);
        } else {
            await createTask({ ...taskData, project: id });
        }
        await refreshData();
    };

    const handleStatusChange = async (taskId, nextStatus) => {
        try {
            await updateTask(taskId, { status: nextStatus });
            await refreshData();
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
            await refreshData();
            setTaskToDelete(null);
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to delete task."
            );
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-6xl rounded-xl border border-border bg-card px-6 py-16 text-center text-muted shadow-card">
                Loading project...
            </div>
        );
    }

    if (!project) {
        return (
            <div className="mx-auto max-w-4xl space-y-6">
                <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">
                    {error || "Project not found."}
                </div>
                <Link
                    to="/dashboard/projects"
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Projects
                </Link>
            </div>
        );
    }

    return (
        <div className="app-page">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                    to="/dashboard/projects"
                    className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-text"
                >
                    <ArrowLeft size={16} />
                    Back to Projects
                </Link>
                <div className="flex flex-wrap gap-3">
                    <Link to={`/dashboard/projects/${project._id}/developer`} className="text-sm font-medium text-primary hover:underline">Developer tools</Link>
                    <Link to={`/dashboard/projects/${project._id}/github`} className="text-sm font-medium text-primary hover:underline">GitHub</Link>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            <DashboardPanel>
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-[1.75rem] font-semibold tracking-tight text-text sm:text-[2rem]">
                                {project.name}
                            </h1>
                            <span
                                className={cn(
                                    "rounded-full px-3 py-1 text-xs font-medium",
                                    statusStyles[project.status]
                                )}
                            >
                                {project.archivedAt ? "Archived" : project.status}
                            </span>
                        </div>

                        <p className="max-w-2xl text-muted">
                            {project.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-muted">
                            <span className="inline-flex items-center gap-2">
                                <CalendarDays size={16} />
                                Due {formatDueDate(project.dueDate)}
                            </span>

                            <span className="inline-flex items-center gap-2">
                                <CheckSquare size={16} />
                                {project.tasks} Tasks
                            </span>
                        </div>
                    </div>

                    {!project.archivedAt && !project.workspaceArchived && <Button
                        onClick={() => {
                            setSelectedTask(null);
                            setIsTaskModalOpen(true);
                        }}
                    >
                        <Plus size={18} />
                        Add Task
                    </Button>}
                </div>

                <div className="mt-6">
                    <div className="mb-2 flex justify-between text-sm">
                        <span className="text-muted">Project Progress</span>
                        <span className="font-semibold text-text">
                            {project.progress}%
                        </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-hover">
                        <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${project.progress}%` }}
                        />
                    </div>
                </div>
            </DashboardPanel>

            <ProjectPlanning key={project.updatedAt || project._id} project={project} onRefresh={refreshData} />

            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-text">
                        Project Tasks ({tasks.length})
                    </h2>
                </div>

                {tasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center shadow-card">
                        <p className="text-base font-medium text-text">
                            No tasks in this project yet
                        </p>
                        <p className="mt-1 text-sm text-muted">
                            Add your first task to start tracking progress automatically.
                        </p>
                        {!project.archivedAt && !project.workspaceArchived && <Button
                            className="mt-5"
                            onClick={() => {
                                setSelectedTask(null);
                                setIsTaskModalOpen(true);
                            }}
                        >
                            Add Task
                        </Button>}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {tasks.map((task) => (
                            <TaskRow
                                key={task._id}
                                task={task}
                                showProject={false}
                                readOnly={Boolean(project.archivedAt || project.workspaceArchived)}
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
            </section>

            {!project.archivedAt && !project.workspaceArchived && (
                <ProjectAiAssistant
                    projectId={project._id}
                    projectDueDate={project.dueDate}
                    onAcceptDraftTask={(draftData) =>
                        handleSaveTask(draftData, null)
                    }
                />
            )}

            <TaskModal
                open={isTaskModalOpen}
                onClose={() => {
                    setIsTaskModalOpen(false);
                    setSelectedTask(null);
                }}
                onSaveTask={handleSaveTask}
                selectedTask={selectedTask}
                projects={[project]}
                defaultProjectId={project._id}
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

export default ProjectDetailPage;
