import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProjectById, getProjects } from "../../api/projectApi";
import { createTask } from "../../api/taskApi";
import DashboardPanel from "../../components/common/DashboardPanel";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import { useWorkspace } from "../../hooks/useWorkspace";
import TaskModal from "../task/components/TaskModal";
import { DeveloperLoad } from "./DeveloperControls";
import ResourceLibrary from "./ResourceLibrary";
import SprintPlanner from "./SprintPlanner";
import useDeveloperData, { developerError } from "./useDeveloperData";
import WorkList from "./WorkList";

const tabs = [
    ["backlog", "Backlog"], ["issues", "Issues"], ["sprints", "Sprints"],
    ["document", "Documentation"], ["snippet", "Snippets"], ["release", "Releases"],
];

function DeveloperProject({ project }) {
    const [tab, setTab] = useState("backlog");
    const [creating, setCreating] = useState(false);
    const [revision, setRevision] = useState(0);
    const refresh = () => setRevision((current) => current + 1);
    const writable = !project.archivedAt && !project.workspaceArchived;
    const canManage = writable && project.canManage;
    const isWork = tab === "backlog" || tab === "issues";
    const showSprints = tab === "sprints";
    const sprints = useDeveloperData(project._id, canManage && isWork ? "sprints?state=open" : null, revision);
    const openSprints = sprints?.result?.data ?? [];

    return <>
        {!writable && <p className="text-sm text-muted">This project is archived. Developer tools are read-only.</p>}
        <div aria-label="Developer views" role="group" className="flex flex-wrap gap-2">
            {tabs.map(([id, label]) => <Button key={id} variant={tab === id ? "primary" : "secondary"} aria-pressed={tab === id}
                onClick={() => setTab(id)}>{label}</Button>)}
        </div>
        {isWork && sprints?.error && <DeveloperLoad state={sprints} retry={refresh} label="sprint options" />}
        {isWork && <WorkList key={tab} project={project._id} view={tab} revision={revision} onChanged={refresh}
            openSprints={openSprints} onCreate={writable ? () => setCreating(true) : null} />}
        {showSprints && <SprintPlanner project={project._id} canManage={canManage} revision={revision} refresh={refresh} />}
        {!isWork && !showSprints && <ResourceLibrary key={tab} project={project._id} kind={tab} writable={writable}
            canManage={canManage} revision={revision} refresh={refresh} />}
        <TaskModal open={creating} onClose={() => setCreating(false)} selectedTask={null}
            defaultProjectId={project._id} projects={[project]} creationKind={tab === "issues" ? "bug" : "task"}
            onSaveTask={async (fields) => {
                await createTask({ ...fields, project: project._id });
                refresh();
            }} />
    </>;
}

export default function DeveloperPage() {
    const { id } = useParams();
    const { activeWorkspace, loading } = useWorkspace();
    const workspaceId = activeWorkspace?._id;
    const [list, setList] = useState(null);
    const [project, setProject] = useState(null);
    const [selection, setSelection] = useState(null);
    const [retry, setRetry] = useState(0);
    const scope = list && list.workspaceId === workspaceId ? list : null;
    const visible = scope?.projects ?? [];
    const chosen = id ?? visible.find(({ _id }) => selection?.workspaceId === workspaceId && _id === selection?.projectId)?._id
        ?? visible.find(({ archivedAt }) => !archivedAt)?._id ?? visible[0]?._id;

    useEffect(() => {
        if (id || loading) return;
        let current = true;
        getProjects(workspaceId, "all").then(({ data }) => {
            if (current) setList({ workspaceId, projects: data.data });
        }).catch((error) => {
            if (current) setList({ workspaceId, error: developerError(error) });
        });
        return () => { current = false; };
    }, [id, loading, workspaceId, retry]);

    useEffect(() => {
        if (!chosen) return;
        let current = true;
        getProjectById(chosen).then(({ data }) => {
            if (current) setProject({ id: chosen, result: data.data });
        }).catch((error) => {
            if (current) setProject({ id: chosen, error: developerError(error) });
        });
        return () => { current = false; };
    }, [chosen, retry]);

    const record = project?.id === chosen ? project : null;
    const reload = () => setRetry((value) => value + 1);
    return <div className="app-page">
        <PageHeader title="Developer tools" description={id ? record?.result?.name : activeWorkspace?.name}>
            {id && <Link className="text-sm font-medium text-primary hover:underline" to={`/dashboard/projects/${id}`}>Back to project</Link>}
            {!id && visible.length > 0 && <label className="grid min-w-0 gap-1 text-sm">Project
                <select className="field max-w-full sm:w-64" value={chosen}
                    onChange={(event) => setSelection({ workspaceId, projectId: event.target.value })}>
                    {visible.map(({ _id, name, archivedAt }) => <option key={_id} value={_id}>{name}{archivedAt ? " (archived)" : ""}</option>)}
                </select>
            </label>}
        </PageHeader>
        {!id && <DeveloperLoad state={scope} retry={reload} label="projects" />}
        {!id && scope?.projects?.length === 0 && <DashboardPanel><p className="text-sm text-muted">Create a project to use developer tools.</p></DashboardPanel>}
        {chosen && <DeveloperLoad state={record} retry={reload} label="project" />}
        {record?.result && <DeveloperProject key={chosen} project={record.result} />}
    </div>;
}
