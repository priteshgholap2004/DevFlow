import { useEffect, useState } from "react";
import { getWorkspaces } from "../api/workspaceApi";
import { useAuth } from "../hooks/useAuth";
import { WorkspaceContext } from "./workspace-context";

export function WorkspaceProvider({ children }) {
    const { user } = useAuth();
    const userId = user?._id;
    const [workspaceState, setWorkspaceState] = useState(null);
    const [activeWorkspaceId, setActiveWorkspaceId] = useState(() =>
        localStorage.getItem("activeWorkspaceId")
    );
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let ignore = false;

        if (!userId) {
            return;
        }

        const loadWorkspaces = async () => {
            try {
                setLoading(true);
                const response = await getWorkspaces();
                if (ignore) return;

                const list = response.data.data || [];
                setWorkspaceState({ userId, list });

                setActiveWorkspaceId((currentId) => {
                    const exists = list.some((w) => w._id === currentId);
                    const nextId = exists ? currentId : (list.find((workspace) => !workspace.archivedAt) ?? list[0])?._id || null;
                    if (nextId) {
                        localStorage.setItem("activeWorkspaceId", nextId);
                    }
                    return nextId;
                });
            } catch {
                if (!ignore) {
                    setWorkspaceState({ userId, list: [] });
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        loadWorkspaces();

        return () => {
            ignore = true;
        };
    }, [userId]);

    const refreshWorkspaces = async () => {
        if (!userId) return;
        const token = localStorage.getItem("token");
        const response = await getWorkspaces();
        if (token !== localStorage.getItem("token")) return;
        const list = response.data.data || [];
        setWorkspaceState({ userId, list });
        if (list.length > 0 && !list.some((w) => w._id === activeWorkspaceId)) {
            const next = list.find((workspace) => !workspace.archivedAt) ?? list[0];
            setActiveWorkspaceId(next._id);
            localStorage.setItem("activeWorkspaceId", next._id);
        }
    };

    const selectWorkspace = (workspaceId) => {
        setActiveWorkspaceId(workspaceId);
        if (workspaceId) {
            localStorage.setItem("activeWorkspaceId", workspaceId);
        }
    };

    const visibleWorkspaces = workspaceState && workspaceState.userId === userId ? workspaceState.list : [];
    const activeWorkspace =
        visibleWorkspaces.find((w) => w._id === activeWorkspaceId) ||
        visibleWorkspaces.find((workspace) => !workspace.archivedAt) || visibleWorkspaces[0] ||
        null;

    return (
        <WorkspaceContext.Provider
            value={{
                workspaces: visibleWorkspaces,
                activeWorkspace,
                loading: Boolean(userId) && (loading || workspaceState?.userId !== userId),
                selectWorkspace,
                refreshWorkspaces,
            }}
        >
            {children}
        </WorkspaceContext.Provider>
    );
}
