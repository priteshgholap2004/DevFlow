import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import DashboardPanel from "../../components/common/DashboardPanel";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/common/PageHeader";
import { deleteGitHub, postGitHub } from "../../api/githubApi";
import { DeveloperLoad } from "../developer/DeveloperControls";
import useGitHubQuery, { githubError } from "./useGitHubQuery";

export function GitHubAccountPanel() {
    const [revision, setRevision] = useState(0);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const state = useGitHubQuery("connection", revision);
    const account = state?.result?.data;
    const refresh = () => setRevision((value) => value + 1);

    async function change(action) {
        setPending(true);
        setError("");
        try {
            if (action === "connect") {
                const { data } = await postGitHub("connection/start");
                window.location.assign(data.data.url);
                return;
            }
            await deleteGitHub("connection");
            refresh();
        } catch (err) {
            setError(githubError(err));
        } finally {
            setPending(false);
        }
    }

    return <DashboardPanel title="GitHub">
        <DeveloperLoad state={state} retry={refresh} label="GitHub connection" />
        {account && (account.enabled ? <>
            <p className="mb-3 text-sm text-muted">{account.login ? `Connected as ${account.login}. Access expires after eight hours.`
                : "Connect your GitHub account for read-only access to repositories where the DevFlow GitHub App is installed."}</p>
            <div className="flex flex-wrap gap-2">
                <Button disabled={pending} onClick={() => change("connect")}>{account.login ? "Reconnect GitHub" : "Connect GitHub"}</Button>
                {account.login && <Button variant="secondary" disabled={pending} onClick={() => change("disconnect")}>Disconnect GitHub</Button>}
                <a className="inline-flex min-h-9 items-center px-2 text-sm font-medium text-primary hover:underline"
                    href={account.installUrl} target="_blank" rel="noopener noreferrer">Install the GitHub App</a>
            </div>
        </> : <>
            <p className="text-sm text-muted">GitHub integration is unconfigured.</p>
            {account.login && <Button variant="secondary" disabled={pending} className="mt-3" onClick={() => change("disconnect")}>Disconnect GitHub</Button>}
        </>)}
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </DashboardPanel>;
}

export function GitHubCallback() {
    const { search, pathname } = useLocation();
    const navigate = useNavigate();
    const [authorization] = useState(() => {
        const query = new URLSearchParams(search);
        return { code: query.get("code"), state: query.get("state") };
    });
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        if (search) window.history.replaceState(window.history.state, "", pathname);
    }, [pathname, search]);

    async function finish() {
        setPending(true);
        setError("");
        try {
            await postGitHub("connection/finish", authorization);
            navigate("/dashboard/settings", { replace: true });
        } catch (err) {
            setError(githubError(err));
        } finally {
            setPending(false);
        }
    }
    return <main className="mx-auto grid max-w-lg gap-4 px-4 py-10">
        <PageHeader title="Connect GitHub" />
        <DashboardPanel>
            {authorization.code && authorization.state
                ? <Button onClick={finish} disabled={pending}>Finish GitHub connection</Button>
                : <p role="status" className="text-sm text-muted">GitHub authorization was declined or expired.</p>}
            {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
            <Link className="mt-4 block text-sm text-primary hover:underline" to="/dashboard/settings">Back to settings</Link>
        </DashboardPanel>
    </main>;
}
