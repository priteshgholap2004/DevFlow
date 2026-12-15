import { BrowserRouter, Routes, Route } from "react-router-dom";
import { BarChart3, Activity, Users } from "lucide-react";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import Settings from "../pages/Settings";
import DashboardLayout from "../layouts/DashboardLayout";
import NotFound from "../pages/NotFound";
import ProjectsPage from "../features/project/pages/ProjectsPage";
import ProjectDetailPage from "../features/project/pages/ProjectDetailPage";
import TasksPage from "../features/task/pages/TasksPage";
import ModulePlaceholder from "../components/common/ModulePlaceholder";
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
                        <Route
                            path="analytics"
                            element={
                                <ModulePlaceholder
                                    title="Analytics"
                                    description="Monitor project completion rates and workspace velocity."
                                    phase="Planned — Phase 4"
                                    icon={BarChart3}
                                />
                            }
                        />
                        <Route
                            path="activity"
                            element={
                                <ModulePlaceholder
                                    title="Activity"
                                    description="Review recent actions and updates across your workspace."
                                    phase="Planned — Phase 4"
                                    icon={Activity}
                                />
                            }
                        />
                        <Route
                            path="team"
                            element={
                                <ModulePlaceholder
                                    title="Team"
                                    description="Manage workspace collaborators, invites, and roles."
                                    phase="Planned — Phase 4"
                                    icon={Users}
                                />
                            }
                        />
                        <Route path="settings" element={<Settings />} />
                    </Route>
                </Route>

                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default AppRoutes;
