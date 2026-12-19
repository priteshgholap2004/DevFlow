import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";

function TaskDeleteModal({ open, task, onClose, onConfirm }) {
    return (
        <Modal open={open} onClose={onClose} label="Delete task">
            <div className="w-[calc(100vw-2rem)] max-w-md bg-card p-5 sm:p-6">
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
