import { useEffect, useState } from "react";
import { readGitHub } from "../../api/githubApi";

export const githubError = (error) => error.response?.data?.message ?? "GitHub request failed. Try again.";

export default function useGitHubQuery(path, revision) {
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!path) return;
        const job = new AbortController();
        readGitHub(path, job.signal).then(({ data }) => {
            if (!job.signal.aborted) setState({ path, revision, result: data });
        }).catch((error) => {
            if (!job.signal.aborted) setState({ path, revision, error: githubError(error) });
        });
        return () => job.abort();
    }, [path, revision]);
    return state?.path === path && state?.revision === revision ? state : null;
}
