import {
  Menu,
  Bell,
  Plus,
  ChevronDown,
  LogOut,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import Avatar from "../ui/Avatar";
import GlobalSearchModal from "../common/GlobalSearchModal";
import { useLayout } from "../../hooks/useLayout";
import { useAuth } from "../../hooks/useAuth";
import { useTheme } from "../../hooks/useTheme";
import { getActivities, markAllActivitiesRead } from "../../api/activityApi";
import { formatDate } from "../../lib/utils";

function Navbar() {
  const { toggleSidebar, openMobileSidebar } = useLayout();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    let ignore = false;

    const loadNotifications = async () => {
      try {
        const response = await getActivities({ limit: 6 });
        if (!ignore) {
          setNotifications(response.data.data || []);
          setUnreadCount(response.data.unreadCount || 0);
        }
      } catch {
        // Ignore transient notification fetch failures
      }
    };

    loadNotifications();

    return () => {
      ignore = true;
    };
  }, []);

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

  const handleBellClick = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);

    if (nextOpen) {
      try {
        const response = await getActivities({ limit: 6 });
        setNotifications(response.data.data || []);
        setUnreadCount(response.data.unreadCount || 0);
      } catch {
        // Ignore
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllActivitiesRead();
      setUnreadCount(0);
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );
    } catch {
      // Ignore
    }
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
      <header
        className="
        sticky
        top-0
        z-30
        flex
        h-16
        sm:h-[72px]
        items-center
        justify-between
        gap-3
        border-b
        border-border
        bg-card/95
        backdrop-blur-xl
        px-4
        sm:px-6
        lg:px-8
        "
      >
        {/* LEFT */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={handleMenuClick}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted transition-colors hover:bg-hover hover:text-text"
            aria-label="Toggle Sidebar"
          >
            <Menu size={18} />
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 flex-1 max-w-xs md:max-w-md lg:max-w-lg items-center justify-between rounded-xl border border-border bg-background px-3.5 text-left transition hover:border-primary/40 hover:bg-card sm:flex"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-sm text-muted">
              <Search size={16} className="shrink-0" />
              <span className="truncate">Search projects, tasks, or team...</span>
            </span>

            <span className="ml-2 shrink-0 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted">
              Ctrl K
            </span>
          </button>
        </div>

        {/* RIGHT */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:bg-hover hover:text-text sm:hidden"
            aria-label="Search"
          >
            <Search size={17} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:bg-hover hover:text-text"
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            title={isDark ? "Light Mode" : "Dark Mode"}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={handleBellClick}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:bg-hover hover:text-text"
              aria-label="Notifications"
            >
              <Bell size={17} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed left-3 right-3 top-16 mt-1 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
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
                      No recent notifications.
                    </p>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item._id}
                        className={`px-4 py-3 text-sm ${
                          item.isRead ? "opacity-75" : "bg-primary/5"
                        }`}
                      >
                        <p className="text-text">{item.message}</p>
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

          <Button
            onClick={() => navigate("/dashboard/projects?create=true")}
            className="h-9 px-3 sm:px-4"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Create Project</span>
          </Button>

          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl border border-border bg-background p-1 pr-2 transition-colors hover:bg-hover"
            >
              <Avatar
                name={user?.name || "Emma"}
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
