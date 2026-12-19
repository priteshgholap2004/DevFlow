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
        <Modal open={open} onClose={onClose} label={selectedProject ? "Edit project" : "New project"}>
            <form
                className="w-[calc(100vw-2rem)] max-w-xl bg-card"
                onSubmit={(event) => { event.preventDefault(); void handleSubmit(); }}
            >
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
                        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
                            {errors.submit}
                        </div>
                    )}

                    <div>
                        <label htmlFor="project-project-name" className="mb-1.5 block text-sm font-medium text-text">
                            Project Name
                        </label>

                        <input
                            id="project-project-name"
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Enter project name"
                            className="field w-full py-2.5"
                        />

                        {errors.name && (
                            <p className="mt-1.5 text-xs text-danger">
                                {errors.name}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="project-description" className="mb-1.5 block text-sm font-medium text-text">
                            Description
                        </label>

                        <textarea
                            id="project-description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="4"
                            placeholder="Describe your project..."
                            className="field w-full resize-none py-2.5"
                        />

                        {errors.description && (
                            <p className="mt-1.5 text-xs text-danger">
                                {errors.description}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="project-status" className="mb-1.5 block text-sm font-medium text-text">
                                Status
                            </label>

                            <select
                                id="project-status"
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="field w-full py-2.5"
                            >
                                <option value="Active">Active</option>
                                <option value="Review">Review</option>
                                <option value="Completed">Completed</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="project-due-date" className="mb-1.5 block text-sm font-medium text-text">
                                Due Date
                            </label>

                            <input
                                id="project-due-date"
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
                              : "Create Project"}
                    </button>
                </div>
            </form>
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
