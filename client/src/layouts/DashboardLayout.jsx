import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Sidebar from "../components/layout/Sidebar";

export default function DashboardLayout() {
    return (
        <div className="flex h-dvh overflow-hidden bg-background text-text">
            <a href="#workspace-content" className="sr-only z-50 rounded-lg bg-card p-3 text-primary focus:not-sr-only focus:absolute">
                Skip to content
            </a>
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
                <Navbar />
                <main id="workspace-content" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-7 xl:px-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
