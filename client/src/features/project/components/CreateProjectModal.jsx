import { useState } from "react";
import Modal from "../../../components/ui/Modal";

const INITIAL_FORM_DATA = {
    name: "",
    description: "",
    status: "Active",
    dueDate: "",
};

function getInitialFormData(selectedProject) {
    if (!selectedProject) {
        return INITIAL_FORM_DATA;
    }

    return {
        name: selectedProject.name || "",
        description: selectedProject.description || "",
        status: selectedProject.status || "Active",
        dueDate: selectedProject.dueDate
            ? selectedProject.dueDate.split("T")[0]
            : "",
    };
}

function ProjectModalForm({
    open,
    onClose,
    onCreateProject,
    onUpdateProject,
    selectedProject,
}) {
    const [formData, setFormData] = useState(() =>
        getInitialFormData(selectedProject)
    );
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const isEditMode = selectedProject !== null;

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: "",
            }));
        }
    };

    const isFormValid =
        formData.name.trim() &&
        formData.description.trim() &&
        formData.dueDate;

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = "Project name is required.";
        }

        if (!formData.description.trim()) {
            newErrors.description = "Description is required.";
        }

        if (!formData.dueDate) {
            newErrors.dueDate = "Due date is required.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm() || submitting) return;

        try {
            setSubmitting(true);
            if (isEditMode) {
                await onUpdateProject(selectedProject._id, formData);
            } else {
                await onCreateProject(formData);
            }
            onClose();
        } catch (err) {
            setErrors((prev) => ({
                ...prev,
                submit:
                    err.response?.data?.message ||
                    "Failed to save project.",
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
                            {isEditMode ? "Edit Project" : "Create New Project"}
                        </h2>

                        <p className="mt-0.5 text-xs text-muted sm:text-sm">
                            {isEditMode
                                ? "Update the project details."
                                : "Fill in the project details below."}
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
                            Project Name
                        </label>

                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Enter project name"
                            className="w-full rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />

                        {errors.name && (
                            <p className="mt-1.5 text-xs text-danger">
                                {errors.name}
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
                            rows="4"
                            placeholder="Describe your project..."
                            className="w-full resize-none rounded-xl border border-border bg-elevated/80 px-4 py-3 text-sm text-text placeholder:text-muted outline-none transition focus:border-primary focus:bg-surface"
                        />

                        {errors.description && (
                            <p className="mt-1.5 text-xs text-danger">
                                {errors.description}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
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
                                <option value="Active">Active</option>
                                <option value="Review">Review</option>
                                <option value="Completed">Completed</option>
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
                              : "Create Project"}
                    </button>
                </div>
            </div>
        </Modal>
    );
}

function CreateProjectModal(props) {
    if (!props.open) return null;

    return (
        <ProjectModalForm
            key={props.selectedProject?._id || "new"}
            {...props}
        />
    );
}

export default CreateProjectModal;
