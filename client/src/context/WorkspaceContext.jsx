import { useEffect, useState } from "react";
import { getWorkspaces } from "../api/workspaceApi";
import { useAuth } from "../hooks/useAuth";
import { WorkspaceContext } from "./workspace-context";

export function WorkspaceProvider({ children }) {
    const { isAuthenticated } = useAuth();
    const [workspaces, setWorkspaces] = useState([]);
    const [activeWorkspaceId, setActiveWorkspaceId] = useState(() =>
        localStorage.getItem("activeWorkspaceId")
    );
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let ignore = false;

        if (!isAuthenticated) {
            return;
        }

        const loadWorkspaces = async () => {
            try {
                setLoading(true);
                const response = await getWorkspaces();
                if (ignore) return;

                const list = response.data.data || [];
                setWorkspaces(list);

                setActiveWorkspaceId((currentId) => {
                    const exists = list.some((w) => w._id === currentId);
                    const nextId = exists ? currentId : list[0]?._id || null;
                    if (nextId) {
                        localStorage.setItem("activeWorkspaceId", nextId);
                    }
                    return nextId;
                });
            } catch {
                if (!ignore) {
                    setWorkspaces([]);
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
    }, [isAuthenticated]);

    const refreshWorkspaces = async () => {
        if (!isAuthenticated) return;
        const response = await getWorkspaces();
        const list = response.data.data || [];
        setWorkspaces(list);
        if (list.length > 0 && !list.some((w) => w._id === activeWorkspaceId)) {
            setActiveWorkspaceId(list[0]._id);
            localStorage.setItem("activeWorkspaceId", list[0]._id);
        }
    };

    const selectWorkspace = (workspaceId) => {
        setActiveWorkspaceId(workspaceId);
        if (workspaceId) {
            localStorage.setItem("activeWorkspaceId", workspaceId);
        }
    };

    const visibleWorkspaces = isAuthenticated ? workspaces : [];
    const activeWorkspace =
        visibleWorkspaces.find((w) => w._id === activeWorkspaceId) ||
        visibleWorkspaces[0] ||
        null;

    return (
        <WorkspaceContext.Provider
            value={{
                workspaces: visibleWorkspaces,
                activeWorkspace,
                loading,
                selectWorkspace,
                refreshWorkspaces,
            }}
        >
            {children}
        </WorkspaceContext.Provider>
    );
}
