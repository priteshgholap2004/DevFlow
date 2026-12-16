import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

function NotFound() {
    const { isAuthenticated } = useAuth();
    const targetPath = isAuthenticated ? "/dashboard" : "/login";

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center text-text">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                404 Error
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Page Not Found
            </h1>
            <p className="mt-3 max-w-md text-sm text-muted">
                The page you are looking for does not exist or has been moved.
            </p>
            <Link
                to={targetPath}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-white shadow-glow transition hover:bg-primaryHover"
            >
                {isAuthenticated ? "Back to Dashboard" : "Back to Login"}
            </Link>
        </div>
    );
}

export default NotFound;
