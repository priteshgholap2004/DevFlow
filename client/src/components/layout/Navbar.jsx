import {
  Menu,
  Bell,
  Plus,
  ChevronDown,
  LogOut,
  Search,
  PanelLeft,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import Avatar from "../ui/Avatar";
import GlobalSearchModal from "../common/GlobalSearchModal";
import { useLayout } from "../../hooks/useLayout";
import { useAuth } from "../../hooks/useAuth";
import { useWorkspace } from "../../hooks/useWorkspace";
import { navigationGroups } from "../../constants/navigation";
import ThemeToggle from "../ui/ThemeToggle";
import useNotifications from "../../hooks/useNotifications";
import { formatDate } from "../../lib/utils";
import { canManageProjects } from "../../lib/workspacePermissions";

function Navbar() {
  const { toggleSidebar, openMobileSidebar, sidebarCollapsed, mobileSidebarOpen } = useLayout();
  const { user, logout } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const { pathname } = useLocation();
  const section = navigationGroups.flatMap((group) => group.links).find((item) => item.href === pathname);
  const canCreate = canManageProjects(activeWorkspace, user?._id) &&
    !["/dashboard", "/dashboard/projects"].includes(pathname);
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { inbox, refresh, readAll } = useNotifications(user?._id);
  const { data: notifications, unreadCount } = inbox;

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        if (notifRef.current?.contains(document.activeElement)) notifRef.current.querySelector("button")?.focus();
        if (profileRef.current?.contains(document.activeElement)) profileRef.current.querySelector("button")?.focus();
        setNotifOpen(false);
        setProfileOpen(false);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleBellClick = () => {
    if (!notifOpen) void refresh().catch(() => {});
    setNotifOpen((previous) => !previous);
  };

  const handleMarkAllRead = () => {
    void readAll().catch(() => {});
  };

  const handleMenuClick = () => {
    if (window.innerWidth < 768) {
      openMobileSidebar();
    } else {
      toggleSidebar();
    }
  };

  return (
    <>
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-5 xl:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={handleMenuClick} className="icon-button md:hidden" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={mobileSidebarOpen}>
            <Menu size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={handleMenuClick} className="icon-button hidden md:inline-flex" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <PanelLeft size={19} aria-hidden="true" />
          </button>
          <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm md:flex">
            <Link className="truncate text-muted hover:text-primary" to="/dashboard">{activeWorkspace?.name || "Workspace"}</Link>
            <span aria-hidden="true" className="text-muted">/</span>
            <span aria-current="page" className="truncate font-medium">{section?.title || (pathname.endsWith("/github") ? "GitHub" : pathname.endsWith("/developer") ? "Developer tools" : pathname.startsWith("/dashboard/tasks/") ? "Task details" : "Project details")}</span>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search projects and tasks" className="icon-button sm:w-auto sm:gap-2 sm:border sm:border-border sm:px-2.5">
            <Search size={17} aria-hidden="true" />
            <span className="hidden text-sm sm:inline">Search</span>
            <kbd className="hidden rounded border border-border bg-elevated px-1 text-[11px] lg:inline">Ctrl K</kbd>
          </button>
          <ThemeToggle />

          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={handleBellClick}
              className="icon-button relative"
              aria-label="Notifications"
              aria-expanded={notifOpen}
            >
              <Bell size={17} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-dangerAction px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed left-3 right-3 top-14 mt-1 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span className="text-sm font-semibold text-text">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-72 divide-y divide-border overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-muted">
                      You’re all caught up.
                    </p>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item._id}
                        className={`px-4 py-3 text-sm ${
                          item.isRead ? "opacity-75" : "bg-primary/5"
                        }`}
                      >
                        <Link onClick={() => setNotifOpen(false)} className="block text-text hover:underline"
                          to={item.task ? `/dashboard/tasks/${item.task}` : item.kind === "invitation" ? "/invitations" : "/dashboard/team"}>
                          {item.message}
                        </Link>
                        <span className="mt-1 block text-xs text-muted">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-border p-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate("/dashboard/activity");
                    }}
                    className="w-full rounded-xl py-1.5 text-xs font-medium text-primary transition hover:bg-primary/10"
                  >
                    View all activity
                  </button>
                </div>
              </div>
            )}
          </div>

          {canCreate && (
            <Button onClick={() => navigate("/dashboard/projects?create=true")} aria-label="Create project" className="px-2.5">
              <Plus size={16} aria-hidden="true" />
              <span className="hidden lg:inline">Create project</span>
            </Button>
          )}

          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-label="Account"
              aria-expanded={profileOpen}
              className="flex items-center gap-2 rounded-xl border border-border bg-background p-1 pr-2 transition-colors hover:bg-hover"
            >
              <Avatar
                name={user?.name}
                image={user?.avatar}
                size="sm"
              />

              <span className="hidden text-sm font-medium text-text lg:block">
                {user?.name}
              </span>

              <ChevronDown size={14} className="hidden text-muted sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-card p-3 shadow-2xl">
                <div className="px-2 py-1">
                  <p className="truncate text-sm font-semibold text-text">
                    {user?.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {user?.email}
                  </p>
                </div>

                <hr className="my-2 border-border" />
                <Link to="/dashboard/settings" onClick={() => setProfileOpen(false)} className="block rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-hover">Settings</Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </>
  );
}

export default Navbar;
