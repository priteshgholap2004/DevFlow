import { Navigate, Outlet } from "react-router-dom";
import SessionRetry from "../components/common/SessionRetry";
import { useAuth } from "../hooks/useAuth";

function ProtectedRoute() {
    const { isAuthenticated, loading, sessionError, retrySession } = useAuth();

    if (sessionError) return <SessionRetry retrySession={retrySession} />;

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="text-muted">
                    Loading...
                </div>
            </div>
        )
    }

    return isAuthenticated ? (
        <Outlet />
    ) : (
        <Navigate to="/login" replace />
    );
}

export default ProtectedRoute;
