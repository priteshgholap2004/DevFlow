import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import AnalyticsPage from "../pages/AnalyticsPage";
import ActivityPage from "../pages/ActivityPage";
import Settings from "../pages/Settings";
import DashboardLayout from "../layouts/DashboardLayout";
import NotFound from "../pages/NotFound";
import ProjectsPage from "../features/project/pages/ProjectsPage";
import ProjectDetailPage from "../features/project/pages/ProjectDetailPage";
import TasksPage from "../features/task/pages/TasksPage";
import TeamPage from "../features/workspace/pages/TeamPage";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<PublicRoute />}>
                    <Route path="/" element={<Login />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<DashboardLayout />}>
                        <Route index element={<Dashboard />} />
                        <Route path="projects" element={<ProjectsPage />} />
                        <Route
                            path="projects/:id"
                            element={<ProjectDetailPage />}
                        />
                        <Route path="tasks" element={<TasksPage />} />
                        <Route path="analytics" element={<AnalyticsPage />} />
                        <Route path="activity" element={<ActivityPage />} />
                        <Route path="team" element={<TeamPage />} />
                        <Route path="settings" element={<Settings />} />
                    </Route>
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default AppRoutes;
