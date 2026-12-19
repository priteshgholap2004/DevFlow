import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";

import Login from "../pages/Login";
import Landing from "../pages/Landing";
import Register from "../pages/Register";
import RecoverPassword from "../pages/RecoverPassword";
import Dashboard from "../pages/Dashboard";
import AnalyticsPage from "../pages/AnalyticsPage";
import ActivityPage from "../pages/ActivityPage";
import Settings from "../pages/Settings";
import DashboardLayout from "../layouts/DashboardLayout";
import NotFound from "../pages/NotFound";
import ProjectsPage from "../features/project/pages/ProjectsPage";
import ProjectDetailPage from "../features/project/pages/ProjectDetailPage";
import TasksPage from "../features/task/pages/TasksPage";
import TaskDetailPage from "../features/task/pages/TaskDetailPage";
import TeamPage from "../features/workspace/pages/TeamPage";
import InvitationPage from "../features/workspace/pages/InvitationPage";
import CalendarPage from "../features/calendar/CalendarPage";
import { GitHubCallback } from "../features/github/GitHubAccount";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

const DeveloperPage = lazy(() => import("../features/developer/DeveloperPage"));
const ProjectGitHub = lazy(() => import("../features/github/ProjectGitHub"));

function DeveloperRoute() {
    return <Suspense fallback={<p role="status" className="text-sm text-muted">Loading developer tools…</p>}><DeveloperPage /></Suspense>;
}

function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<PublicRoute />}>
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<RecoverPassword />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                    <Route path="/github/callback" element={<GitHubCallback />} />
                    <Route path="/dashboard" element={<DashboardLayout />}>
                        <Route index element={<Dashboard />} />
                        <Route path="projects" element={<ProjectsPage />} />
                        <Route
                            path="projects/:id"
                            element={<ProjectDetailPage />}
                        />
                        <Route path="projects/:id/developer" element={<DeveloperRoute />} />
                        <Route path="projects/:id/github" element={<Suspense fallback={<p role="status">Loading GitHub…</p>}><ProjectGitHub /></Suspense>} />
                        <Route path="tasks" element={<TasksPage />} />
                        <Route path="tasks/:id" element={<TaskDetailPage />} />
                        <Route path="calendar" element={<CalendarPage />} />
                        <Route path="developer" element={<DeveloperRoute />} />
                        <Route path="analytics" element={<AnalyticsPage />} />
                        <Route path="activity" element={<ActivityPage />} />
                        <Route path="team" element={<TeamPage />} />
                        <Route path="settings" element={<Settings />} />
                    </Route>
                </Route>

                <Route path="/invitations" element={<InvitationPage />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default AppRoutes;
