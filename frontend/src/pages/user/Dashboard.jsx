import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  LogOut,
  MapPin,
  Menu,
  Plus,
  User as UserIcon,
  X,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import ConfirmDialog from "../../components/ConfirmDialog";
import BrandLogo from "../../components/BrandLogo";
import ThemeToggle from "../../components/ThemeToggle";
import { getMyReports } from "../../services/issues";
import { getMyRequests } from "../../services/requests";
import { getUnreadNotificationCount as getUnreadNotifications } from "../../services/notifications";
import { NOTIFICATIONS_READ_EVENT } from "../../utils/notificationReadState";
import { getCurrentUser, logoutUser } from "../../services/auth";

const reportsNavigation = [
  { to: "/my-reports", label: "My Reports", icon: FileText },
  { to: "/my-requests", label: "My requests", icon: ClipboardList, countKey: "pending" },
  { to: "/my-completed-facilities", label: "Completed facilities", icon: CheckCircle2 },
];

const accountNavigation = [
  { to: "/notifications", label: "Notifications", icon: Bell, countKey: "unread" },
  { to: "/profile", label: "Profile", icon: UserIcon },
];

function UserAvatar({ user, size = "h-10 w-10" }) {
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200`}>
      {initial}
    </span>
  );
}

function NavigationLink({
  item,
  count = 0,
  isCollapsed,
  closeMenu,
}) {
  const Icon = item.icon;
  const countDescription = item.countKey === "pending" ? "pending requests" : "unread notifications";

  return (
    <NavLink
      aria-label={count > 0 ? `${item.label}, ${count} ${countDescription}` : item.label}
      className={({ isActive }) =>
        `group relative flex h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
          isActive
            ? "bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
            : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        } ${isCollapsed ? "justify-center px-0" : ""}`
      }
      key={item.to}
      onClick={closeMenu}
      title={isCollapsed ? item.label : undefined}
      to={item.to}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-blue-600"
            />
          )}
          <Icon
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 ${
              isActive
                ? "text-blue-700 dark:text-blue-300"
                : "text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200"
            }`}
          />
          {!isCollapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
          {count > 0 && (
            <span
              aria-hidden="true"
              className={`rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold leading-4 text-blue-800 dark:bg-blue-950 dark:text-blue-200 ${
                isCollapsed ? "absolute right-0 top-0 min-w-4 px-1 text-center" : "ml-auto"
              }`}
            >
              {count > 99 ? "99+" : count}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

function Sidebar({
  user,
  isOpen,
  isCollapsed,
  toggleCollapsed,
  closeMenu,
  onLogout,
  isSigningOut,
  pendingRequestCount,
  unreadNotificationCount,
}) {
  const sidebarPadding = isCollapsed ? "px-2" : "px-4";

  return (
    <aside
      aria-label="Community sidebar"
      className={`resident-sidebar fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-[width,transform] duration-200 dark:border-slate-700 dark:bg-slate-900 md:sticky md:top-0 md:bottom-auto md:translate-x-0 md:shadow-none ${
        isCollapsed ? "md:w-16" : "md:w-72"
      } ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      id="community-sidebar"
    >
      <div className={`flex items-center py-5 ${sidebarPadding} ${isCollapsed ? "flex-col gap-3" : "justify-between gap-2"}`}>
        <NavLink
          aria-label="Sadak Sewa Community portal"
          className={`flex min-w-0 items-center gap-3 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            isCollapsed ? "justify-center px-0" : "px-2"
          }`}
          onClick={closeMenu}
          title={isCollapsed ? "Sadak Sewa Community portal" : undefined}
          to="/report"
        >
          <BrandLogo />
          {!isCollapsed && (
            <span className="min-w-0">
              <span className="block truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Sadak Sewa
              </span>
              <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                Community portal
              </span>
            </span>
          )}
        </NavLink>
        <button
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white md:grid"
          onClick={toggleCollapsed}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          type="button"
        >
          {isCollapsed ? (
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          ) : (
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </div>

      <nav aria-label="Main" className={`flex flex-1 flex-col overflow-y-auto ${sidebarPadding}`}>
        <NavLink
          aria-label="Report road"
          className={`relative mb-5 flex h-11 w-full items-center gap-3 rounded-xl bg-blue-700 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
            isCollapsed ? "justify-center px-0" : ""
          }`}
          end
          onClick={closeMenu}
          title={isCollapsed ? "Report road" : undefined}
          to="/report"
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-white"
                />
              )}
              <span className="relative grid h-5 w-5 shrink-0 place-items-center">
                <MapPin aria-hidden="true" className="h-5 w-5" />
                <Plus aria-hidden="true" className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-blue-700 stroke-[3]" />
              </span>
              {!isCollapsed && <span>Report road</span>}
            </>
          )}
        </NavLink>

        <div className="flex-1 space-y-6">
          <section aria-label="Reports">
            {!isCollapsed && (
              <h2
                className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500"
                id="reports-menu-label"
              >
                REPORTS
              </h2>
            )}
            <div className="flex flex-col gap-1">
              {reportsNavigation.map((item) => (
                <NavigationLink
                  count={item.countKey === "pending" ? pendingRequestCount : 0}
                  isCollapsed={isCollapsed}
                  item={item}
                  key={item.to}
                  closeMenu={closeMenu}
                />
              ))}
            </div>
          </section>

          <section aria-label="Account">
            {!isCollapsed && (
              <h2
                className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500"
                id="account-menu-label"
              >
                ACCOUNT
              </h2>
            )}
            <div className="flex flex-col gap-1">
              {accountNavigation.map((item) => (
                <NavigationLink
                  count={item.countKey === "unread" ? unreadNotificationCount : 0}
                  isCollapsed={isCollapsed}
                  item={item}
                  key={item.to}
                  closeMenu={closeMenu}
                />
              ))}
            </div>
          </section>
        </div>
      </nav>

      <div className={`mt-auto border-t border-slate-100 py-4 dark:border-slate-800 ${sidebarPadding}`}>
        <div
          className={`mb-3 flex min-w-0 items-center gap-3 ${
            isCollapsed ? "justify-center" : "px-2"
          }`}
          title={isCollapsed ? `${user?.name || "Loading account"} · ${user?.role || "Resident"}` : undefined}
        >
          <UserAvatar user={user} />
          {!isCollapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                {user?.name || "Loading account"}
              </span>
              <span className="mt-0.5 block truncate text-xs capitalize text-slate-500 dark:text-slate-400">
                {user?.role || "Resident"}
              </span>
            </span>
          )}
        </div>
        <button
          aria-label={isSigningOut ? "Signing out" : "Log out"}
          className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-wait disabled:opacity-60 dark:text-slate-300 dark:hover:bg-rose-950 dark:hover:text-rose-300 ${
            isCollapsed ? "justify-center px-0" : ""
          }`}
          disabled={isSigningOut}
          onClick={onLogout}
          title={isCollapsed ? "Log out" : undefined}
          type="button"
        >
          <LogOut aria-hidden="true" className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span>{isSigningOut ? "Signing out..." : "Log out"}</span>}
        </button>
      </div>
    </aside>
  );
}

function Header({ user, isMenuOpen, toggleMenu }) {
  return (
    <header className="resident-portal-header sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 sm:px-7">
      <div className="flex items-center gap-3">
        <button
          aria-controls="community-sidebar"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
          onClick={toggleMenu}
          type="button"
        >
          {isMenuOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
        <div>
          <p className="text-xs font-medium text-slate-400 dark:text-slate-500">Sadak Sewa / Community</p>
          <p className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">Resident portal</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <span className="hidden max-w-40 truncate text-sm font-semibold text-slate-700 dark:text-slate-200 sm:inline">
          {user?.name || "Welcome"}
        </span>
        <UserAvatar size="h-9 w-9" user={user} />
      </div>
    </header>
  );
}

export default function DashboardLayout() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => window.localStorage.getItem("sadak-sewa-sidebar-collapsed") === "true",
  );
  const [isDesktop, setIsDesktop] = useState(() => window.innerWidth >= 768);
  const [pendingRequestCount, setPendingRequestCount] = useState(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [myReports, setMyReports] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isReportPage = location.pathname === "/report";
  const isCollapsed = isDesktop && isSidebarCollapsed;

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => active && setUser(currentUser))
      .catch((requestError) => {
        if (!active) return;
        if (requestError.message === "Session expired, login again") {
          navigate("/login", { replace: true });
          return;
        }
        setError(requestError instanceof Error ? requestError.message : "Unable to load your account.");
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    window.localStorage.setItem(
      "sadak-sewa-sidebar-collapsed",
      String(isSidebarCollapsed),
    );
  }, [isSidebarCollapsed]);

  useEffect(() => {
    const updateDesktopState = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", updateDesktopState);
    return () => window.removeEventListener("resize", updateDesktopState);
  }, []);

  useEffect(() => {
    let active = true;

    getMyRequests()
      .then((requests) => {
        if (active) {
          setPendingRequestCount(
            requests.filter((request) => request.status === "pending").length,
          );
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load request counts.");
        }
      });

    getMyReports()
      .then((reports) => {
        if (active) {
          setMyReports(reports);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load notification counts.");
        }
      });

    getUnreadNotifications()
      .then(({ unreadCount }) => {
        if (active) setUnreadNotificationCount(unreadCount);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load notification counts.");
        }
      });

    const handleNotificationsRead = () => setUnreadNotificationCount(0);
    window.addEventListener(NOTIFICATIONS_READ_EVENT, handleNotificationsRead);

    return () => {
      active = false;
      window.removeEventListener(NOTIFICATIONS_READ_EVENT, handleNotificationsRead);
    };
  }, [location.pathname]);

  const logout = async () => {
    setIsLogoutDialogOpen(false);
    if (isSigningOut) return;

    setIsSigningOut(true);
    setError("");
    try {
      await logoutUser();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to sign out. Please try again.");
      setIsSigningOut(false);
    }
  };

  const closeMenu = () => setIsMenuOpen(false);
  const toggleCollapsed = () => setIsSidebarCollapsed((collapsed) => !collapsed);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen]);

  return (
    <div className={`resident-portal-shell flex min-h-screen bg-slate-50 text-slate-900 ${isReportPage ? "report-layout" : ""}`}>
      {isMenuOpen && (
        <button
          aria-label="Close navigation menu"
          className="fixed inset-0 z-40 bg-slate-950/60 md:hidden"
          onClick={closeMenu}
          type="button"
        />
      )}
      <Sidebar
        closeMenu={closeMenu}
        isCollapsed={isCollapsed}
        isOpen={isMenuOpen}
        isSigningOut={isSigningOut}
        onLogout={() => !isSigningOut && setIsLogoutDialogOpen(true)}
        pendingRequestCount={pendingRequestCount}
        toggleCollapsed={toggleCollapsed}
        unreadNotificationCount={unreadNotificationCount}
        user={user}
      />
      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        message="You will need to sign in again to access your reports and account."
        onCancel={() => setIsLogoutDialogOpen(false)}
        onConfirm={logout}
        title="Sign out of Sadak Sewa?"
      />
      <div className="min-w-0 flex-1">
        <Header
          isMenuOpen={isMenuOpen}
          toggleMenu={() => setIsMenuOpen((open) => !open)}
          user={user}
        />
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-7 lg:p-9">
          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
              {error}
            </div>
          )}
          <Outlet context={{ user, setUser, myReports }} />
          <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
            A safer road network starts with your report.
          </footer>
        </main>
      </div>
    </div>
  );
}
