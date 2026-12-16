import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";

function TaskDeleteModal({ open, task, onClose, onConfirm }) {
    return (
        <Modal open={open} onClose={onClose}>
            <div className="w-[92vw] max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl">
                <h2 className="text-xl font-semibold text-text">Delete Task</h2>

                <p className="mt-4 text-sm text-muted">
                    Are you sure you want to delete{" "}
                    <span className="font-semibold text-text">
                        &quot;{task?.title}&quot;
                    </span>
                    ?
                </p>

                <p className="mt-2 text-sm text-danger">
                    This action cannot be undone.
                </p>

                <div className="mt-8 flex justify-end gap-3">
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>

                    <Button variant="danger" onClick={onConfirm}>
                        Delete Task
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

export default TaskDeleteModal;
