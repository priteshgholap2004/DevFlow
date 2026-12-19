import PageHeader from "../../../components/common/PageHeader";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "../../../components/ui/Button";
import ProjectGrid from "../components/ProjectGrid";
import {
    getProjects,
    createProject,
    updateProject,
    deleteProject,
} from "../../../api/projectApi";
import ProjectToolbar from "../components/ProjectToolbar";
import CreateProjectModal from "../components/CreateProjectModal";
import Modal from "../../../components/ui/Modal";
import { useAuth } from "../../../hooks/useAuth";
import { canManageProjects } from "../../../lib/workspacePermissions";
import { useWorkspace } from "../../../hooks/useWorkspace";

function ProjectsPage() {
    const { activeWorkspace } = useWorkspace();
    const { user } = useAuth();
    const canManage = canManageProjects(activeWorkspace, user?._id);
    const activeWorkspaceId = activeWorkspace?._id;
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [archive, setArchive] = useState("active");
    const [sort, setSort] = useState("newest");

    const isCreateParam = searchParams.get("create") === "true";
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(isCreateParam);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedProject, setSelectedProject] = useState(null);

    const [projectToDelete, setProjectToDelete] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const refreshProjects = async () => {
        const response = await getProjects(activeWorkspaceId, archive);
        setProjects(response.data.data);
        setError("");
    };

    useEffect(() => {
        let ignore = false;

        const loadProjects = async () => {
            try {
                const response = await getProjects(activeWorkspaceId, archive);
                if (!ignore) {
                    setProjects(response.data.data);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                            "Failed to fetch projects."
                    );
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadProjects();

        return () => {
            ignore = true;
        };
    }, [activeWorkspaceId, archive]);

    const handleCreateProject = async (projectData) => {
        await createProject({
            ...projectData,
            ...(activeWorkspaceId ? { workspace: activeWorkspaceId } : {}),
        });
        await refreshProjects();
    };

    const handleUpdateProject = async (projectId, projectData) => {
        await updateProject(projectId, projectData);
        await refreshProjects();
    };

    const handleDeleteClick = (project) => {
        setProjectToDelete(project);
        setIsDeleteModalOpen(true);
    };

    const handleDeleteProject = async () => {
        if (!projectToDelete) return;

        try {
            await deleteProject(projectToDelete._id);
            await refreshProjects();
            setProjectToDelete(null);
            setIsDeleteModalOpen(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Failed to delete project."
            );
        }
    };

    const handleEditClick = (project) => {
        setSelectedProject(project);
        setIsProjectModalOpen(true);
    };

    const filteredProjects = projects.filter((project) => {
        const matchesSearch = project.name
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesStatus =
            status === "all" ||
            project.status.toLowerCase() === status;

        return matchesSearch && matchesStatus;
    });

    const sortedProjects = [...filteredProjects].sort((a, b) => {
        switch (sort) {
            case "progress":
                return b.progress - a.progress;

            case "due":
                return new Date(a.dueDate) - new Date(b.dueDate);

            default:
                return new Date(b.createdAt) - new Date(a.createdAt);
        }
    });

    return (
        <div className="app-page">
            <PageHeader title="Projects" description="Track project progress, deadlines, and tasks.">
                {canManage && <Button onClick={() => {
                    setSelectedProject(null);
                    setIsProjectModalOpen(true);
                }}>New project</Button>}
            </PageHeader>

            {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    {error}
                </div>
            )}

            <ProjectToolbar
                search={search}
                onSearchChange={setSearch}
                status={status}
                onStatusChange={setStatus}
                sort={sort}
                onSortChange={setSort}
                archive={archive}
                onArchiveChange={setArchive}
            />

            {/* Project Grid */}
            {loading ? (
                <div className="rounded-xl border border-border bg-card px-6 py-16 text-center text-muted shadow-card">
                    Loading projects...
                </div>
            ) : sortedProjects.length > 0 ? (
                <ProjectGrid
                    projects={sortedProjects}
                    onEdit={canManage ? handleEditClick : undefined}
                    onDelete={canManage ? handleDeleteClick : undefined}
                />
            ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
                    <h2 className="text-xl font-semibold text-text">
                        No projects found
                    </h2>

                    <p className="mt-2 max-w-md text-sm text-muted">
                        Try changing your search or filters, or create a new project.
                    </p>

                    <Button
                        className="mt-6"
                        onClick={() => {
                            setSearch("");
                            setStatus("all");
                            setSort("newest");
                        }}
                    >
                        Clear Filters
                    </Button>
                </div>
            )}

            <CreateProjectModal
                open={canManage && (isProjectModalOpen || isCreateParam)}
                onClose={() => {
                    setIsProjectModalOpen(false);
                    setSelectedProject(null);
                    if (isCreateParam) {
                        searchParams.delete("create");
                        setSearchParams(searchParams, { replace: true });
                    }
                }}
                onCreateProject={handleCreateProject}
                onUpdateProject={handleUpdateProject}
                selectedProject={selectedProject}
            />

            <Modal
                label="Delete project"
                open={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setProjectToDelete(null);
                }}
            >
                <div className="w-[calc(100vw-2rem)] max-w-md rounded-xl bg-card p-5">
                    <h2 className="text-xl font-semibold text-text">
                        Delete Project
                    </h2>

                    <p className="mt-4 text-sm text-muted">
                        Are you sure you want to delete{" "}
                        <span className="font-semibold text-text">
                            "{projectToDelete?.name}"
                        </span>
                        ?
                    </p>

                    <p className="mt-2 text-sm text-danger">
                        This action cannot be undone.
                    </p>

                    <div className="mt-8 flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setIsDeleteModalOpen(false);
                                setProjectToDelete(null);
                            }}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="danger"
                            onClick={handleDeleteProject}
                        >
                            Delete Project
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

export default ProjectsPage;
