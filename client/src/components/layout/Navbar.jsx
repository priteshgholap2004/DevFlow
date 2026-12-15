import { Menu, Bell, Plus, ChevronDown, LogOut, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import Avatar from "../ui/Avatar";
import GlobalSearchModal from "../common/GlobalSearchModal";
import { useLayout } from "../../hooks/useLayout";
import { useAuth } from "../../hooks/useAuth";
import { getActivities, markAllActivitiesRead } from "../../api/activityApi";
import { formatDate } from "../../lib/utils";

function Navbar() {
  const { toggleSidebar, openMobileSidebar } = useLayout();
  const { user, logout } = useAuth();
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
        h-[72px]
        items-center
        justify-between
        border-b
        border-white/5
        bg-surface/80
        backdrop-blur-xl
        px-4
        sm:px-6
        lg:px-8
        "
      >
        {/* LEFT */}
        <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-5">
          <button
            onClick={handleMenuClick}
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-hover"
            aria-label="Toggle Sidebar"
          >
            <Menu size={20} />
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-11 flex-1 max-w-xs md:max-w-md lg:max-w-lg xl:max-w-xl items-center justify-between rounded-2xl border border-border bg-background px-4 text-left transition hover:border-primary/40 sm:flex"
          >
            <span className="flex items-center gap-3 text-sm text-muted">
              <Search size={18} />
              <span>Search projects and tasks...</span>
            </span>

            <span className="rounded-md border border-border px-2 py-1 text-xs text-muted">
              Ctrl + K
            </span>
          </button>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-card sm:hidden"
            aria-label="Search"
          >
            <Search size={19} />
          </button>

          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={handleBellClick}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-card"
              aria-label="Notifications"
            >
              <Bell size={20} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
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
                    className="w-full rounded-lg py-1.5 text-xs font-medium text-primary transition hover:bg-hover"
                  >
                    View all activity
                  </button>
                </div>
              </div>
            )}
          </div>

          <Button
            onClick={() => navigate("/dashboard/projects")}
            className="flex items-center gap-2"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Create</span>
          </Button>

          <div ref={profileRef} className="relative">
            <button
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-card"
            >
              <Avatar name={user?.name || "Guest"} image={user?.avatar} />

              <span className="hidden font-medium lg:block">
                {user?.name}
              </span>

              <ChevronDown size={16} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-surface p-4 shadow-xl">
                <p className="font-semibold">{user?.name}</p>
                <p className="mt-1 text-sm text-muted">{user?.email}</p>

                <hr className="my-3 border-border" />
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-red-400 transition-colors hover:bg-card"
                >
                  <LogOut size={16} />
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
