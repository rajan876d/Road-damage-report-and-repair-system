

// This React Router app does not require a "use client" directive for hooks.
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import DashboardIcon from "../../components/DashboardIcon";
import ConfirmDialog from "../../components/ConfirmDialog";
import ThemeToggle from "../../components/ThemeToggle";
import { getCurrentUser, logoutUser } from "../../services/auth";

export default function AdminLayout() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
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

  return (
    <div
      className={`min-h-screen ${isReviewingReports ? "admin-review-shell bg-[#080d19] text-slate-100" : "bg-slate-50 text-slate-900"}`}
    >
      {isMenuOpen && (
        <button
          aria-label="Close admin menu"
          className="fixed inset-0 z-40 bg-slate-950/40 md:hidden"
          onClick={() => setIsMenuOpen(false)}
          type="button"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r px-4 py-5 shadow-xl transition-transform duration-200 md:translate-x-0 md:shadow-none ${isReviewingReports ? "admin-review-sidebar border-slate-800 bg-[#101a2b]" : "border-slate-200 bg-white"} ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-9 flex items-center gap-3 px-2">
          <span className="grid size-11 place-items-center rounded-xl bg-indigo-700 text-white shadow-sm shadow-indigo-900/20">
            <DashboardIcon className="size-6" name="grid" />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-slate-900">Road Care</span>
            <span className="mt-0.5 block text-xs text-slate-500">Admin workspace</span>
          </span>
        </div>

        <p className="mb-2 px-3 text-[11px] font-bold tracking-[0.16em] text-slate-400">
          ADMINISTRATION
        </p>
        <nav aria-label="Admin menu" className="space-y-1">
          <NavLink
            className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"}`}
            end
            onClick={() => setIsMenuOpen(false)}
            to="/admin"
          >
            <DashboardIcon className="size-5 shrink-0" name="grid" />
            <span>Review reports</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"}`}
            onClick={() => setIsMenuOpen(false)}
            to="/admin/completed"
          >
            <DashboardIcon className="size-5 shrink-0" name="check" />
            <span>Completed work</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"}`}
            onClick={() => setIsMenuOpen(false)}
            to="/admin/users"
          >
            <DashboardIcon className="size-5 shrink-0" name="user" />
            <span>Manage users</span>
          </NavLink>
          <NavLink
            className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"}`}
            onClick={() => setIsMenuOpen(false)}
            to="/admin/requests"
          >
            <DashboardIcon className="size-5 shrink-0" name="bell" />
            <span>Facility requests</span>
          </NavLink>
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-4">
          <div className="mb-3 flex min-w-0 items-center gap-3 px-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-800">
              {user.name?.trim()?.charAt(0)?.toUpperCase() || "A"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{user.name}</span>
              <span className="mt-0.5 block text-xs capitalize text-slate-500">{user.role}</span>
            </span>
          </div>
          <button
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950 dark:hover:text-rose-300 disabled:cursor-wait disabled:opacity-60"
            disabled={isSigningOut}
            onClick={requestLogout}
            type="button"
          >
            <DashboardIcon className="size-5" name="logout" />
            {isSigningOut ? "Signing out..." : "Log out"}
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

      <div className="min-h-screen md:pl-72">
        <header className={`sticky top-0 z-30 flex items-center justify-between border-b px-4 backdrop-blur sm:px-7 ${isReviewingReports ? "h-[54px] border-slate-800 bg-[#101a2b]/95" : "h-[76px] border-slate-200 bg-white/95"}`}>
          <div className="flex items-center gap-3">
            <button
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:hidden"
              onClick={() => setIsMenuOpen((open) => !open)}
              type="button"
            >
              <DashboardIcon className="size-5" name={isMenuOpen ? "close" : "menu"} />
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
            <span className={`hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${isReviewingReports ? "bg-violet-950 text-violet-200" : "bg-indigo-50 text-indigo-800"}`}>
              <span className={`size-2 rounded-full ${isReviewingReports ? "bg-violet-400" : "bg-indigo-600"}`} />
              Administrator
            </span>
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
