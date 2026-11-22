

// This React Router app does not require a "use client" directive for hooks.
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import ConfirmDialog from "../../components/ConfirmDialog";
import ThemeToggle from "../../components/ThemeToggle";
import { getCurrentUser, logoutUser } from "../../services/auth";

const adminNavigation = [
  {
    label: "OPERATIONS",
    items: [
      { to: "/admin", label: "Review reports", icon: FileText, end: true },
      { to: "/admin/requests", label: "Facility requests", icon: ClipboardList, requestSection: true },
      { to: "/admin/completed", label: "Completed work", icon: CheckCircle2 },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [{ to: "/admin/users", label: "Manage users", icon: Users }],
  },
];

function AdminAvatar({ user, size = "h-10 w-10" }) {
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "A";

  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200`}>
      {initial}
    </span>
  );
}

function AdminNavigationLink({ item, isCollapsed, closeMenu, location }) {
  const Icon = item.icon;
  const isActive = item.requestSection
    ? location.pathname.startsWith("/admin/requests") ||
      location.pathname.startsWith("/admin/approved-requests")
    : undefined;

  return (
    <NavLink
      aria-current={isActive ? "page" : undefined}
      className={({ isActive: routeIsActive }) => {
        const active = isActive ?? routeIsActive;
        return `group relative flex h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
          active
            ? "bg-blue-50 font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
            : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        } ${isCollapsed ? "justify-center px-0" : ""}`;
      }}
      end={item.end}
      onClick={closeMenu}
      title={isCollapsed ? item.label : undefined}
      to={item.to}
    >
      {({ isActive: routeIsActive }) => {
        const active = isActive ?? routeIsActive;
        return (
          <>
            {active && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-blue-600"
              />
            )}
            <Icon
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 ${
                active
                  ? "text-blue-700 dark:text-blue-300"
                  : "text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200"
              }`}
            />
            {!isCollapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
          </>
        );
      }}
    </NavLink>
  );
}

export default function AdminLayout() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => window.localStorage.getItem("road-care-admin-sidebar-collapsed") === "true",
  );
  const [isDesktop, setIsDesktop] = useState(() => window.innerWidth >= 768);
  const navigate = useNavigate();
  const location = useLocation();
  const isManagingUsers = location.pathname.startsWith("/admin/users");
  const isViewingCompleted = location.pathname.startsWith("/admin/completed");
  const isViewingRequests =
    location.pathname.startsWith("/admin/requests") ||
    location.pathname.startsWith("/admin/approved-requests");
  const isReviewingReports = location.pathname === "/admin";

  useEffect(() => {
    let isMounted = true;

    getCurrentUser()
      .then((currentUser) => {
        if (!isMounted) return;
        if (currentUser.role !== "admin") {
          navigate("/report", { replace: true });
          return;
        }
        setUser(currentUser);
      })
      .catch((requestError) => {
        if (!isMounted) return;

        if (requestError.message === "Session expired, login again") {
          navigate("/login", { replace: true });
          return;
        }
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load your account.",
        );
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  useEffect(() => {
    window.localStorage.setItem(
      "road-care-admin-sidebar-collapsed",
      String(isSidebarCollapsed),
    );
  }, [isSidebarCollapsed]);

  useEffect(() => {
    const updateDesktopState = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", updateDesktopState);
    return () => window.removeEventListener("resize", updateDesktopState);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen]);

  const requestLogout = () => {
    if (isSigningOut) return;
    setIsLogoutDialogOpen(true);
  };

  const handleLogout = async () => {
    setIsLogoutDialogOpen(false);
    if (isSigningOut) return;

    setIsSigningOut(true);
    setError("");

    try {
      await logoutUser();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to sign out. Please try again.",
      );
      setIsSigningOut(false);
    }
  };

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-sm font-medium text-slate-500">
        Loading admin workspace...
      </main>
    );
  }

  if (!user || user.role !== "admin") return null;

  const isCollapsed = isDesktop && isSidebarCollapsed;
  const closeMenu = () => setIsMenuOpen(false);
  const sidebarPadding = isCollapsed ? "px-2" : "px-4";

  return (
    <div className={`admin-layout-shell flex min-h-screen ${isReviewingReports ? "admin-review-shell bg-[#080d19] text-slate-100" : "bg-slate-50 text-slate-900"}`}>
      {isMenuOpen && (
        <button
          aria-label="Close admin navigation menu"
          className="fixed inset-0 z-40 bg-slate-950/60 md:hidden"
          onClick={closeMenu}
          type="button"
        />
      )}

      <aside
        aria-label="Admin sidebar"
        className={`admin-sidebar fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-[width,transform] duration-200 dark:border-slate-700 dark:bg-slate-900 md:sticky md:top-0 md:bottom-auto md:translate-x-0 md:shadow-none ${isCollapsed ? "md:w-16" : "md:w-72"} ${isReviewingReports ? "admin-review-sidebar border-slate-800 bg-[#101a2b]" : ""} ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
        id="admin-sidebar"
      >
        <div className={`flex items-center py-5 ${sidebarPadding} ${isCollapsed ? "flex-col gap-3" : "justify-between gap-2"}`}>
          <div
            className={`flex min-w-0 items-center gap-3 py-1 ${isCollapsed ? "justify-center px-0" : "px-2"}`}
            title={isCollapsed ? "Road Care Admin workspace" : undefined}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-700 text-white shadow-sm shadow-blue-900/20">
              <ShieldCheck aria-hidden="true" className="h-6 w-6" />
            </span>
            {!isCollapsed && (
              <span className="min-w-0">
                <span className="block truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">Road Care</span>
                <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">Admin workspace</span>
              </span>
            )}
          </div>
          <button
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="admin-sidebar-toggle hidden h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white md:grid"
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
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

        <nav aria-label="Admin menu" className={`flex flex-1 flex-col overflow-y-auto ${sidebarPadding}`}>
          <div className="flex-1 space-y-6">
            {adminNavigation.map((section) => (
              <section aria-label={section.label} key={section.label}>
                {!isCollapsed && (
                  <h2 className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                    {section.label}
                  </h2>
                )}
                <div className="flex flex-col gap-1">
                  {section.items.map((item) => (
                    <AdminNavigationLink
                      closeMenu={closeMenu}
                      isCollapsed={isCollapsed}
                      item={item}
                      key={item.to}
                      location={location}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </nav>

        <div className={`mt-auto border-t border-slate-100 py-4 dark:border-slate-800 ${sidebarPadding}`}>
          <div
            className={`mb-3 flex min-w-0 items-center gap-3 ${isCollapsed ? "justify-center" : "px-2"}`} title={isCollapsed ? `${user.name} · Administrator` : undefined}
          >
            <AdminAvatar user={user} />
            {!isCollapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{user.name}</span>
                <span className="mt-0.5 block truncate text-xs capitalize text-slate-500 dark:text-slate-400">{user.role}</span>
              </span>
            )}
          </div>
          <button
            aria-label={isSigningOut ? "Signing out" : "Log out"}
            className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-wait disabled:opacity-60 dark:text-slate-300 dark:hover:bg-rose-950 dark:hover:text-rose-300 ${isCollapsed ? "justify-center px-0" : ""}`}
            disabled={isSigningOut}
            onClick={requestLogout}
            title={isCollapsed ? "Log out" : undefined}
            type="button"
          >
            <LogOut aria-hidden="true" className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span>{isSigningOut ? "Signing out..." : "Log out"}</span>}
          </button>
        </div>
      </aside>
      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        message="You will need to sign in again to access the administration workspace."
        onCancel={() => setIsLogoutDialogOpen(false)}
        onConfirm={handleLogout}
        title="Sign out of Road Care?"
      />

      <div className="min-w-0 flex-1">
        <header className={`sticky top-0 z-30 flex items-center justify-between border-b px-4 backdrop-blur sm:px-7 ${isReviewingReports ? "h-[54px] border-slate-800 bg-[#101a2b]/95" : "h-[76px] border-slate-200 bg-white/95"}`}>
          <div className="flex items-center gap-3">
            <button
              aria-controls="admin-sidebar"
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white md:hidden"
              onClick={() => setIsMenuOpen((open) => !open)}
              type="button"
            >
              {isMenuOpen ? (
                <X aria-hidden="true" className="h-5 w-5" />
              ) : (
                <Menu aria-hidden="true" className="h-5 w-5" />
              )}
            </button>
            <div>
              <p className="text-xs font-medium text-slate-400">Road Care / Admin</p>
              <p className={`mt-1 text-sm font-bold ${isReviewingReports ? "text-slate-100" : "text-slate-800"}`}>
                {isManagingUsers
                  ? "Manage users"
                  : isViewingCompleted
                    ? "Completed work"
                    : isViewingRequests
                        ? "Facility requests"
                      : "Report review"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="hidden max-w-40 truncate text-sm font-semibold text-slate-700 dark:text-slate-200 sm:inline">
              {user.name}
            </span>
            <AdminAvatar size="h-9 w-9" user={user} />

          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-7 lg:p-9">
          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
              {error}
            </div>
          )}
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
}
