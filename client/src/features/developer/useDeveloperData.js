import { useEffect, useState } from "react";
import { readDeveloper } from "../../api/developerApi";

export const developerError = (error) => error.response?.data?.message ?? "Request failed. Try again.";

export default function useDeveloperData(project, path, revision) {
    const [state, setState] = useState(null);
    useEffect(() => {
        if (!path) return;
        const controller = new AbortController();
        const { signal } = controller;
        readDeveloper(project, path, signal).then(({ data }) => {
            if (!signal.aborted) setState({ project, path, revision, result: data });
        }).catch((error) => {
            if (!signal.aborted) setState({ project, path, revision, error: developerError(error) });
        });
        return () => controller.abort();
    }, [project, path, revision]);
    return state?.project === project && state.path === path && state.revision === revision ? state : null;
}
