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
            <div className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl">
                <div className="flex items-center justify-between border-b border-border p-6">
                    <div>
                        <h2 className="text-xl font-semibold text-text">
                            {isEditMode ? "Edit Task" : "Create New Task"}
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                            {isEditMode
                                ? "Update the task details."
                                : "Add a task and link it to a project."}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 transition hover:bg-background"
                        aria-label="Close modal"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-5 p-6">
                    {errors.submit && (
                        <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                            {errors.submit}
                        </div>
                    )}

                    <div>
                        <label className="mb-2 block text-sm font-medium text-text">
                            Task Title
                        </label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="Enter task title"
                            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-text placeholder:text-muted outline-none focus:border-primary"
                        />
                        {errors.title && (
                            <p className="mt-2 text-sm text-danger">
                                {errors.title}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-text">
                            Description
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                            placeholder="Add optional details..."
                            className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-text placeholder:text-muted outline-none focus:border-primary"
                        />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-text">
                                Project
                            </label>
                            <select
                                name="project"
                                value={formData.project}
                                onChange={handleChange}
                                disabled={Boolean(defaultProjectId) && !isEditMode}
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-text outline-none focus:border-primary disabled:opacity-70"
                            >
                                <option value="">Select project</option>
                                {projects.map((project) => (
                                    <option key={project._id} value={project._id}>
                                        {project.name}
                                    </option>
                                ))}
                            </select>
                            {errors.project && (
                                <p className="mt-2 text-sm text-danger">
                                    {errors.project}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-text">
                                Due Date
                            </label>
                            <input
                                type="date"
                                name="dueDate"
                                value={formData.dueDate}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-text outline-none focus:border-primary"
                            />
                            {errors.dueDate && (
                                <p className="mt-2 text-sm text-danger">
                                    {errors.dueDate}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-text">
                                Status
                            </label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-text outline-none focus:border-primary"
                            >
                                {TASK_STATUSES.map((statusOption) => (
                                    <option key={statusOption} value={statusOption}>
                                        {statusOption}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-text">
                                Priority
                            </label>
                            <select
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-text capitalize outline-none focus:border-primary"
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
                    </div>
                </div>

                <div className="flex justify-end gap-3 border-t border-border p-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-border px-5 py-2.5 text-text transition hover:bg-background"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!isFormValid || submitting}
                        className={`rounded-xl px-5 py-2.5 text-white transition ${
                            isFormValid && !submitting
                                ? "bg-primary hover:opacity-90"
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
