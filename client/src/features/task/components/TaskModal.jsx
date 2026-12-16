import { useState } from "react";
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
    members = [],
    defaultProjectId = "",
}) {
    const [formData, setFormData] = useState(() =>
        getInitialTaskForm(selectedTask, defaultProjectId, projects)
    );
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const isEditMode = selectedTask !== null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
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
        <Modal open={open} onClose={onClose}>
            <div className="w-[92vw] max-w-xl rounded-3xl border border-border bg-card shadow-2xl">
                <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6 sm:py-5">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight text-text sm:text-xl">
                            {isEditMode ? "Edit Task" : "Create New Task"}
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
                        <div className="rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
                            {errors.submit}
                        </div>
                    )}

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted">
                            Task Title
                        </label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="Enter task title"
                            className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />
                        {errors.title && (
                            <p className="mt-1.5 text-xs text-danger">
                                {errors.title}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-muted">
                            Description
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                            placeholder="Add optional details..."
                            className="w-full resize-none rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Project
                            </label>
                            <select
                                name="project"
                                value={formData.project}
                                onChange={handleChange}
                                disabled={Boolean(defaultProjectId) && !isEditMode}
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text outline-none transition focus:border-primary focus:bg-surface disabled:opacity-65"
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
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Assignee
                            </label>
                            <select
                                name="assignee"
                                value={formData.assignee}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                            >
                                <option value="">Unassigned</option>
                                {members.map((member) => {
                                    const memberUser = member.user;
                                    if (!memberUser) return null;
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
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Status
                            </label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                            >
                                {TASK_STATUSES.map((statusOption) => (
                                    <option key={statusOption} value={statusOption}>
                                        {statusOption}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Priority
                            </label>
                            <select
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text capitalize outline-none transition focus:border-primary focus:bg-surface"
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
                            <label className="mb-1.5 block text-xs font-medium text-muted">
                                Due Date
                            </label>
                            <input
                                type="date"
                                name="dueDate"
                                value={formData.dueDate}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text outline-none transition focus:border-primary focus:bg-surface"
                            />
                            {errors.dueDate && (
                                <p className="mt-1.5 text-xs text-danger">
                                    {errors.dueDate}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3 border-t border-border px-5 py-4 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text transition hover:bg-hover"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!isFormValid || submitting}
                        className={`rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-glow transition ${
                            isFormValid && !submitting
                                ? "bg-primary hover:bg-primaryHover"
                                : "cursor-not-allowed bg-primary/50"
                        }`}
                    >
                        {submitting
                            ? "Saving..."
                            : isEditMode
                              ? "Save Changes"
                              : "Create Task"}
                    </button>
                </div>
            </div>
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
