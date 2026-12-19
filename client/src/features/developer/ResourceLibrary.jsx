import { useState } from "react";
import { addDeveloper, deleteDeveloper, saveDeveloper } from "../../api/developerApi";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import DashboardPanel from "../../components/common/DashboardPanel";
import { formatDueDate } from "../../lib/utils";
import { DeveloperLoad, DeveloperPagination } from "./DeveloperControls";
import MarkdownPreview from "./MarkdownPreview";
import useDeveloperData, { developerError } from "./useDeveloperData";

const labels = { document: "document", snippet: "snippet", release: "release" };
const sections = { document: "Documentation", snippet: "Code snippets", release: "Releases" };

function ResourceContent({ resource }) {
    const [copyStatus, setCopyStatus] = useState("");
    async function copy() {
        try {
            await navigator.clipboard.writeText(resource.body);
            setCopyStatus("Snippet copied.");
        } catch {
            setCopyStatus("Clipboard unavailable. Select and copy the snippet text.");
        }
    }
    if (resource.kind !== "snippet") return <MarkdownPreview>{resource.body}</MarkdownPreview>;
    return <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-3">
            {resource.language && <span className="break-words text-sm text-muted">{resource.language}</span>}
            <Button variant="secondary" onClick={copy}>Copy snippet</Button>
            {copyStatus && <span role="status" className="text-sm text-muted">{copyStatus}</span>}
        </div>
        <pre className="max-w-full overflow-x-auto rounded-lg bg-elevated p-3 text-sm"><code>{resource.body}</code></pre>
    </div>;
}

function ResourceEditor({ kind, item, pending, submit, cancel }) {
    const [fields, setFields] = useState({
        title: item?.title ?? "", body: item?.body ?? "", language: item?.language ?? "",
        version: item?.version ?? "", releaseDate: item?.releaseDate?.slice(0, 10) ?? "",
    });
    const bodyLabel = kind === "snippet" ? "Code" : kind === "release" ? "Changelog (Markdown)" : "Content (Markdown)";
    return <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); submit(fields); }}>
        <label className="grid gap-1 text-sm">Title<input className="field" data-dialog-focus value={fields.title} required maxLength={160}
            onChange={(event) => setFields({ ...fields, title: event.target.value })} /></label>
        {kind === "snippet" && <label className="grid gap-1 text-sm">Language<input className="field" maxLength={40}
            value={fields.language} onChange={(event) => setFields({ ...fields, language: event.target.value })} /></label>}
        {kind === "release" && <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1 text-sm">Version<input className="field min-w-0" placeholder="1.0.0" maxLength={40} required
                value={fields.version} onChange={(event) => setFields({ ...fields, version: event.target.value })} /></label>
            <label className="grid min-w-0 gap-1 text-sm">Release date<input className="field min-w-0" type="date" required
                value={fields.releaseDate} onChange={(event) => setFields({ ...fields, releaseDate: event.target.value })} /></label>
        </div>}
        <label className="grid gap-1 text-sm">{bodyLabel}<textarea className={`field min-w-0 ${kind === "snippet" ? "font-mono" : ""}`} rows={9} required maxLength={30000}
            value={fields.body} onChange={(event) => setFields({ ...fields, body: event.target.value })} /></label>
        <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" disabled={pending} onClick={cancel}>Cancel</Button>
            <Button type="submit" disabled={pending}>Save {labels[kind]}</Button>
        </div>
    </form>;
}

export default function ResourceLibrary({ project, kind, writable, canManage, revision, refresh }) {
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [mode, setMode] = useState(null);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const path = `resources/${kind}`;
    const list = useDeveloperData(project, `${path}?page=${page}`, revision);
    const detail = useDeveloperData(project, selected ? `${path}/${selected}` : null, revision);
    const item = detail?.result?.data;
    const label = mode === "new" ? `New ${kind}` : mode === "edit" ? `Edit ${kind}` : mode === "delete" ? `Delete ${kind}` : `View ${kind}`;

    function close() {
        if (pending) return;
        setMode(null);
        setSelected(null);
        setError("");
    }
    async function write(fields) {
        setPending(true);
        setError("");
        try {
            if (mode === "delete") {
                await deleteDeveloper(project, `${path}/${selected}`);
                setSelected(null);
                setMode(null);
            } else {
                const response = mode === "new" ? await addDeveloper(project, path, fields)
                    : await saveDeveloper(project, `${path}/${selected}`, fields);
                setSelected(response.data.data._id);
                setMode("view");
                if (mode === "new") setPage(1);
            }
            refresh();
        } catch (err) {
            setError(developerError(err));
        } finally {
            setPending(false);
        }
    }
    return <DashboardPanel title={sections[kind]}>
        {writable && (kind !== "release" || canManage) && <Button className="mb-3" onClick={() => setMode("new")}>New {kind}</Button>}
        <DeveloperLoad state={list} retry={refresh} label={sections[kind].toLowerCase()} />
        {list?.result && <>
            {!list.result.data.length ? <p className="text-sm text-muted">No {kind}s on this page.</p>
                : <ul className="divide-y divide-border">
                    {list.result.data.map((resource) => <li key={resource._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div className="min-w-0 break-words">
                            <p className="font-medium">{resource.title}</p>
                            {resource.version && <p className="text-sm text-muted">{resource.version} · {formatDueDate(resource.releaseDate)}</p>}
                            {resource.language && <p className="text-sm text-muted">{resource.language}</p>}
                        </div>
                        <Button variant="secondary" onClick={() => { setSelected(resource._id); setMode("view"); }} aria-label={`Open ${resource.title}`}>Open</Button>
                    </li>)}
                </ul>}
            <DeveloperPagination page={page} setPage={setPage} hasMore={list.result.hasMore} />
        </>}
        {mode && <Modal open label={label} onClose={close}>
            <div className="grid w-[calc(100vw-2rem-2px)] min-w-0 max-w-2xl gap-3 p-4 sm:p-6">
                <h2 className="break-words text-lg font-semibold">{mode === "view" && item ? item.title : label}</h2>
                {mode !== "new" && <DeveloperLoad state={detail} retry={refresh} label={kind} />}
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                {(mode === "new" || (mode === "edit" && item)) && <ResourceEditor kind={kind} item={item} pending={pending}
                    submit={write} cancel={mode === "edit" ? () => { setError(""); setMode("view"); } : close} />}
                {mode === "view" && item && <>
                    {item.version && <p className="text-sm text-muted">{item.version} · {formatDueDate(item.releaseDate)}</p>}
                    <ResourceContent resource={item} />
                    <div className="flex flex-wrap justify-end gap-2">
                        {item.canEdit && <Button variant="secondary" onClick={() => setMode("edit")}>Edit {kind}</Button>}
                        {item.canDelete && <Button variant="secondary" onClick={() => setMode("delete")}>Delete {kind}</Button>}
                        <Button onClick={close}>Close</Button>
                    </div>
                </>}
                {mode === "delete" && item && <>
                    <p className="break-words text-sm text-muted">Delete “{item.title}” from this project?</p>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="secondary" disabled={pending} onClick={() => { setError(""); setMode("view"); }}>Cancel</Button>
                        <Button variant="danger" disabled={pending} onClick={() => write()}>Delete {kind}</Button>
                    </div>
                </>}
                {mode === "view" && !item && <Button variant="secondary" onClick={close}>Close</Button>}
            </div>
        </Modal>}
    </DashboardPanel>;
}
