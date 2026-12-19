import { useEffect, useState } from "react";
import { getProjectById } from "../../../api/projectApi";
import Modal from "../../../components/ui/Modal";
import { TASK_PRIORITIES, TASK_STATUSES } from "../constants/taskOptions";

function getInitialTaskForm(selectedTask, defaultProjectId, projects) {
    if (selectedTask) {
        return {
            title: selectedTask.title || "",
            description: selectedTask.description || "",
            project:
                selectedTask.project?._id ||
                selectedTask.project ||
                defaultProjectId ||
                "",
            assignee:
                selectedTask.assignee?._id || selectedTask.assignee || "",
            status: selectedTask.status || "Todo",
            priority: selectedTask.priority || "medium",
            dueDate: selectedTask.dueDate
                ? selectedTask.dueDate.split("T")[0]
                : "",
        };
    }

    return {
        title: "",
        description: "",
        project: defaultProjectId || projects[0]?._id || "",
        assignee: "",
        status: "Todo",
        priority: "medium",
        dueDate: "",
    };
}

function TaskModalForm({
    open,
    onClose,
    onSaveTask,
    selectedTask,
    projects = [],
    defaultProjectId = "",
    creationKind = "task",
}) {
    const [formData, setFormData] = useState(() =>
        getInitialTaskForm(selectedTask, defaultProjectId, projects)
    );
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [roster, setRoster] = useState(null);
    const projectId = formData.project;
    useEffect(() => {
        let canceled = false;
        if (!projectId) return;
        getProjectById(projectId).then(({ data }) => {
            if (!canceled) setRoster({ projectId, people: data.data.assignees ?? [] });
        }).catch(() => { if (!canceled) setRoster({ projectId, people: [] }); });
        return () => { canceled = true; };
    }, [projectId]);

    const isEditMode = selectedTask !== null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
            ...(name === "project" ? { assignee: "" } : {}),
        }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const isFormValid =
        formData.title.trim() && formData.project && formData.dueDate;

    const validateForm = () => {
        const nextErrors = {};

        if (!formData.title.trim()) {
            nextErrors.title = "Task title is required.";
        }
        if (!formData.project) {
            nextErrors.project = "Please select a project.";
        }
        if (!formData.dueDate) {
            nextErrors.dueDate = "Due date is required.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm() || submitting) return;

        try {
            setSubmitting(true);
            await onSaveTask(
                {
                    ...formData,
                    title: formData.title.trim(),
                    description: formData.description.trim(),
                    assignee: formData.assignee || null,
                    ...(creationKind === "bug" ? { kind: "bug" } : {}),
                },
                selectedTask?._id
            );
            onClose();
        } catch (err) {
            setErrors((prev) => ({
                ...prev,
                submit: err.response?.data?.message || "Failed to save task.",
            }));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} label={selectedTask ? "Edit task" : creationKind === "bug" ? "Report bug" : "New task"}>
            <form
                className="w-[calc(100vw-2rem)] max-w-xl bg-card"
                onSubmit={(event) => { event.preventDefault(); void handleSubmit(); }}
            >
                <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6 sm:py-5">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight text-text sm:text-xl">
                            {isEditMode ? "Edit Task" : creationKind === "bug" ? "Report Bug" : "Create New Task"}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted sm:text-sm">
                            {isEditMode
                                ? "Update the task details."
                                : "Add a task and link it to a project."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-hover hover:text-text"
                        aria-label="Close modal"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-4 p-5 sm:space-y-5 sm:p-6">
                    {errors.submit && (
                        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
                            {errors.submit}
                        </div>
                    )}

                    <div>
                        <label htmlFor="task-task-title" className="mb-1.5 block text-sm font-medium text-text">
                            Task Title
                        </label>
                        <input
                            id="task-task-title"
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="Enter task title"
                            className="field w-full py-2.5"
                        />
                        {errors.title && (
                            <p className="mt-1.5 text-xs text-danger">
                                {errors.title}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="task-description" className="mb-1.5 block text-sm font-medium text-text">
                            Description
                        </label>
                        <textarea
                            id="task-description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                            placeholder="Add optional details..."
                            className="field w-full resize-none py-2.5"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="task-project" className="mb-1.5 block text-sm font-medium text-text">
                                Project
                            </label>
                            <select
                                id="task-project"
                                name="project"
                                value={formData.project}
                                onChange={handleChange}
                                disabled={Boolean(defaultProjectId) && !isEditMode}
                                className="field w-full py-2.5"
                            >
                                <option value="">Select project</option>
                                {projects.map((project) => (
                                    <option key={project._id} value={project._id}>
                                        {project.name}
                                    </option>
                                ))}
                            </select>
                            {errors.project && (
                                <p className="mt-1.5 text-xs text-danger">
                                    {errors.project}
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="task-assignee" className="mb-1.5 block text-sm font-medium text-text">
                                Assignee
                            </label>
                            <select
                                id="task-assignee"
                                name="assignee"
                                value={formData.assignee}
                                onChange={handleChange}
                                className="field w-full py-2.5"
                            >
                                <option value="">Unassigned</option>
                                {(roster?.projectId === projectId ? roster.people : []).map((memberUser) => {
                                    return (
                                        <option
                                            key={memberUser._id}
                                            value={memberUser._id}
                                        >
                                            {memberUser.name}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                            <label htmlFor="task-status" className="mb-1.5 block text-sm font-medium text-text">
                                Status
                            </label>
                            <select
                                id="task-status"
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="field w-full py-2.5"
                            >
                                {TASK_STATUSES.map((statusOption) => (
                                    <option key={statusOption} value={statusOption}>
                                        {statusOption}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="task-priority" className="mb-1.5 block text-sm font-medium text-text">
                                Priority
                            </label>
                            <select
                                id="task-priority"
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className="field w-full py-2.5"
                            >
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

                        <div>
                            <label htmlFor="task-due-date" className="mb-1.5 block text-sm font-medium text-text">
                                Due Date
                            </label>
                            <input
                                id="task-due-date"
                                type="date"
                                name="dueDate"
                                value={formData.dueDate}
                                onChange={handleChange}
                                className="field w-full py-2.5"
                            />
                            {errors.dueDate && (
                                <p className="mt-1.5 text-xs text-danger">
                                    {errors.dueDate}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-border px-5 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-outline bg-surface px-5 py-2.5 text-sm font-medium text-text transition hover:bg-hover"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={!isFormValid || submitting}
                        className={`rounded-lg px-5 py-2.5 text-sm font-medium text-white shadow-glow transition ${
                            isFormValid && !submitting
                                ? "bg-action hover:bg-primaryHover"
                                : "cursor-not-allowed bg-action/50"
                        }`}
                    >
                        {submitting
                            ? "Saving..."
                            : isEditMode
                              ? "Save Changes"
                                : creationKind === "bug" ? "Create Bug" : "Create Task"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

function TaskModal(props) {
    if (!props.open) return null;

    return (
        <TaskModalForm
            key={props.selectedTask?._id || props.defaultProjectId || "new"}
            {...props}
        />
    );
}

export default TaskModal;
