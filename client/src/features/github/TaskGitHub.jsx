import { useState } from "react";
import { Link } from "react-router-dom";
import DashboardPanel from "../../components/common/DashboardPanel";
import Button from "../../components/ui/Button";
import { putGitHub } from "../../api/githubApi";
import useGitHubQuery, { githubError } from "./useGitHubQuery";

export default function TaskGitHub({ id }) {
    const path = `tasks/${id}`;
    const [revision, setRevision] = useState(0);
    const [number, setNumber] = useState("");
    const [kind, setKind] = useState("issue");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const state = useGitHubQuery(path, revision);
    const data = state?.result?.data;
    if (!data?.enabled || !data.linked) {
        return state?.error ? <p className="text-sm text-danger" role="alert">{state.error}
            {" "}<Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>Retry GitHub</Button></p> : null;
    }
    async function save(payload) {
        setPending(true);
        setError("");
        try {
            await putGitHub(path, payload);
            setNumber("");
            setRevision((value) => value + 1);
        } catch (err) {
            setError(githubError(err));
        } finally {
            setPending(false);
        }
    }
    const reference = data.reference;
    return <DashboardPanel title="GitHub reference">
        {!data.available && <p className="text-sm text-muted">Connect an authorized GitHub account in <Link to="/dashboard/settings" className="text-primary underline">Settings</Link> to see links.</p>}
        {data.available && (reference
            ? <a className="font-medium text-primary underline" href={reference.url} target="_blank" rel="noopener noreferrer">
                {reference.kind === "issue" ? "Issue" : "Pull request"} #{reference.number}</a>
            : <p className="text-sm text-muted">No GitHub reference on this task.</p>)}
        {data.canEdit && data.available && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => {
            event.preventDefault();
            void save({ kind, number: Number(number) });
        }}>
            <label className="grid gap-1 text-sm">Type<select className="field" value={kind} onChange={(event) => setKind(event.target.value)}>
                <option value="issue">Issue</option><option value="pull">Pull request</option>
            </select></label>
            <label className="grid gap-1 text-sm">Number<input required type="number" min="1" className="field w-28" value={number}
                onChange={(event) => setNumber(event.target.value)} /></label>
            <Button type="submit" disabled={pending}>Save GitHub reference</Button>
            {reference && <Button variant="secondary" disabled={pending} onClick={() => save({ kind: null })}>Remove reference</Button>}
        </form>}
        {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
    </DashboardPanel>;
}
