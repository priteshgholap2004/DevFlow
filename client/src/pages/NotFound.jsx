import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "../components/layout/Brand";
import ThemeToggle from "../components/ui/ThemeToggle";
import { useAuth } from "../hooks/useAuth";

export default function NotFound() {
    const { isAuthenticated } = useAuth();
    const path = isAuthenticated ? "/dashboard" : "/";
    return (
        <div className="min-h-dvh bg-background text-text">
            <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
                <Brand to={path} />
                <ThemeToggle />
            </header>
            <main className="mx-auto max-w-lg px-5 py-16 sm:py-24">
                <p className="text-sm font-semibold text-primary">404</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
                <p className="mt-2 text-sm text-muted">Check the address or return to DevFlow.</p>
                <Link to={path} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-white hover:bg-primaryHover">
                    <ArrowLeft size={16} aria-hidden="true" />
                    {isAuthenticated ? "Back to Dashboard" : "Back to home"}
                </Link>
            </main>
        </div>
    );
}
