import { LayoutDashboard, FolderKanban, SquareCheck, ChartNoAxesCombined, Activity, CalendarDays, Code, Settings, Users } from "lucide-react";

export const navigationGroups = [
    { label: "Workspace", links: [
        { title: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
        { title: "Projects", icon: FolderKanban, href: "/dashboard/projects" },
        { title: "Tasks", icon: SquareCheck, href: "/dashboard/tasks" },
        { title: "Calendar", icon: CalendarDays, href: "/dashboard/calendar" },
        { title: "Developer tools", icon: Code, href: "/dashboard/developer" },
    ] },
    { label: "Team", links: [
        { title: "Members", icon: Users, href: "/dashboard/team" },
        { title: "Activity", icon: Activity, href: "/dashboard/activity" },
    ] },
    { label: "Insights", links: [
        { title: "Analytics", icon: ChartNoAxesCombined, href: "/dashboard/analytics" },
    ] },
    { label: "Preferences", links: [
        { title: "Settings", icon: Settings, href: "/dashboard/settings" },
    ] },
];
