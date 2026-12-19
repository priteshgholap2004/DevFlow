import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { deleteGitHub, postGitHub } from "../../api/githubApi";
import DashboardPanel from "../../components/common/DashboardPanel";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { DeveloperLoad, DeveloperPagination } from "../developer/DeveloperControls";
import useGitHubQuery, { githubError } from "./useGitHubQuery";

function RepositoryPicker({ path, onLinked }) {
    const [installation, setInstallation] = useState("");
    const [installationPage, setInstallationPage] = useState(1);
    const [repository, setRepository] = useState("");
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [confirmed, setConfirmed] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const installations = useGitHubQuery(`installations?page=${installationPage}`, revision);
    const repos = useGitHubQuery(installation ? `installations/${installation}/repositories?page=${page}` : null, revision);
    const retry = () => setRevision((value) => value + 1);
    function choosePage(next) {
        setPage(next);
        setRepository("");
        setConfirmed(false);
    }
    async function link(event) {
        event.preventDefault();
        setPending(true);
        setError("");
        try {
            await postGitHub(path, { installationId: Number(installation), repositoryId: Number(repository), page, confirm: confirmed });
            onLinked();
        } catch (err) {
            setError(githubError(err));
        } finally {
            setPending(false);
        }
    }
    return <form className="grid max-w-lg gap-3" onSubmit={link}>
        <DeveloperLoad state={installations} retry={retry} label="GitHub installations" />
        {installations?.result?.data.length === 0 && <p className="text-sm text-muted">
            No installations found. Install the GitHub App from Settings and allow the repositories you want to link.
        </p>}
        {installations?.result?.data.length > 0 && <label className="grid gap-1 text-sm">Installation
            <select className="field max-w-full" value={installation} onChange={(event) => { setInstallation(event.target.value); choosePage(1); }}>
                <option value="">Choose an installation</option>
                {installations.result.data.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select></label>}
        <DeveloperPagination page={installationPage} hasMore={installations?.result?.hasMore} setPage={(next) => {
            setInstallationPage(next); setInstallation(""); choosePage(1);
        }} />
        {installation && <DeveloperLoad state={repos} retry={retry} label="GitHub repositories" />}
        {repos?.result && (repos.result.data.length ? <label className="grid gap-1 text-sm">Repository
            <select id="github-repository-picker" className="field max-w-full" value={repository} onChange={(event) => {
                setRepository(event.target.value); setConfirmed(false);
            }}>
                <option value="">Choose a repository</option>
                {repos.result.data.map(({ id, name, private: isPrivate }) => <option value={id} key={id}>{name}{isPrivate ? " (private)" : ""}</option>)}
            </select></label> : <p className="text-sm text-muted">No repositories are accessible on this page.</p>)}
        <DeveloperPagination page={page} hasMore={repos?.result?.hasMore} setPage={choosePage} />
        {repository && <>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)} />Link this repository to the project and show GitHub event summaries in project activity.</label>
            <Button className="justify-self-start" type="submit" disabled={pending || !confirmed}>Link repository</Button>
        </>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </form>;
}

function ImportIssue({ path, issue, close }) {
    const [dueDate, setDueDate] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    async function submit(event) {
        event.preventDefault();
        setPending(true);
        setError("");
        try {
            const { data } = await postGitHub(`${path}/import`, { number: issue.id, dueDate, confirm: confirmed });
            setResult(data);
        } catch (err) {
            setError(githubError(err));
        } finally {
            setPending(false);
        }
    }
    return <Modal open label="Import GitHub issue" onClose={() => { if (!pending) close(); }}>
        <div className="grid w-[calc(100vw-2rem-2px)] max-w-lg gap-3 p-4">
            <h2 className="break-words text-lg font-semibold">Import #{issue.id} {issue.title}</h2>
            {result ? <>
                <p role="status" className="text-sm">{result.created ? "Issue imported." : "This issue was already imported."}</p>
                <Link className="text-sm font-medium text-primary underline" to={`/dashboard/tasks/${result.data._id}`}>Open task</Link>
                <Button variant="secondary" onClick={close}>Close</Button>
            </> : <form className="grid gap-3" onSubmit={submit}>
                <label className="grid gap-1 text-sm">Due date<input required className="field" type="date" value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)} /></label>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)} />Share this issue’s title with everyone who can access the DevFlow project.</label>
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" disabled={pending} onClick={close}>Cancel</Button>
                    <Button type="submit" disabled={!confirmed || pending}>Import issue</Button>
                </div>
            </form>}
        </div>
    </Modal>;
}

const views = [["commits", "Commits"], ["pulls", "Pull requests"], ["branches", "Branches"], ["issues", "Issues"]];

export default function ProjectGitHub() {
    const { id } = useParams();
    const path = `projects/${id}`;
    const [view, setView] = useState("commits");
    const [page, setPage] = useState(1);
    const [revision, setRevision] = useState(0);
    const [issue, setIssue] = useState(null);
    const [confirmUnlink, setConfirmUnlink] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const status = useGitHubQuery(path, revision);
    const settings = status?.result?.data;
    const connection = useGitHubQuery(settings?.enabled ? "connection" : null, revision);
    const data = useGitHubQuery(settings?.linked && connection?.result?.data.login ? `${path}/items?view=${view}&page=${page}` : null, revision);
    const refresh = () => setRevision((value) => value + 1);
    async function unlink() {
        setPending(true);
        setError("");
        try {
            await deleteGitHub(path);
            setConfirmUnlink(false);
            refresh();
        } catch (err) {
            setError(githubError(err));
        } finally {
            setPending(false);
        }
    }
    return <div className="app-page">
        <PageHeader title="GitHub">
            <Link to={`/dashboard/projects/${id}`} className="text-sm text-primary hover:underline">Back to project</Link>
            <Link to="/dashboard/settings" className="text-sm text-primary hover:underline">GitHub account settings</Link>
        </PageHeader>
        <DashboardPanel title="Repository">
            <DeveloperLoad state={status} retry={refresh} label="project connection" />
            {settings && !settings.enabled && <p className="text-sm text-muted">GitHub integration is unconfigured.</p>}
            {settings?.enabled && <DeveloperLoad state={connection} retry={refresh} label="GitHub account" />}
            {connection?.result && !connection.result.data.login && <p className="text-sm text-muted">Connect your GitHub account in Settings to access repositories.</p>}
            {settings?.enabled && !settings.linked && connection?.result?.data.login &&
                (settings.canManage ? <RepositoryPicker path={path} onLinked={refresh} /> : <p className="text-sm text-muted">A project manager can link a repository.</p>)}
            {settings?.linked && <div className="space-y-3">
                {!data?.result && <p className="text-sm text-muted">This project has a linked repository.</p>}
                {data?.result && <a className="break-words font-medium text-primary underline" href={data.result.repository.url}
                    target="_blank" rel="noopener noreferrer">{data.result.repository.name}</a>}
                {connection?.result?.data.login && <>
                    <div className="flex flex-wrap gap-2">
                        {views.map(([id, label]) => <Button key={id} variant={view === id ? "primary" : "secondary"} aria-pressed={view === id}
                            onClick={() => { setView(id); setPage(1); }}>{label}</Button>)}
                    </div>
                    <DeveloperLoad state={data} retry={refresh} label={view} />
                    {data?.result && (data.result.data.length ? <ul className="divide-y divide-border">
                        {data.result.data.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                            <div className="min-w-0 flex-1 basis-48 break-words">
                                <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">{item.title || "Untitled"}</a>
                                {item.detail && <p className="text-xs text-muted">{item.detail}</p>}
                            </div>
                            {view === "issues" && settings.canManage && <Button variant="secondary" onClick={() => setIssue(item)}>Import #{item.id}</Button>}
                        </li>)}
                    </ul> : <p className="text-sm text-muted">No {view} on this page.</p>)}
                    <DeveloperPagination page={page} setPage={setPage} hasMore={data?.result?.hasMore} />
                </>}
                {settings.canManage && <Button variant="secondary" onClick={() => setConfirmUnlink(true)}>Unlink repository</Button>}
            </div>}
        </DashboardPanel>
        {issue && <ImportIssue path={path} issue={issue} close={() => setIssue(null)} />}
        {confirmUnlink && <Modal open label="Unlink GitHub repository" onClose={() => { if (!pending) setConfirmUnlink(false); }}>
            <div className="grid w-[calc(100vw-2rem-2px)] max-w-md gap-3 p-4">
                <h2 className="text-lg font-semibold">Unlink GitHub repository</h2>
                <p className="text-sm">This stops repository access and future GitHub activity for the project. Imported tasks stay in DevFlow.</p>
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="secondary" disabled={pending} onClick={() => { setError(""); setConfirmUnlink(false); }}>Cancel</Button>
                    <Button variant="danger" disabled={pending} onClick={unlink}>Unlink repository</Button>
                </div>
            </div>
        </Modal>}
    </div>;
}
