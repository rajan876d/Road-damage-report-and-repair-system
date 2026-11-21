import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import ConfirmDialog from "../../components/ConfirmDialog";
import DashboardIcon from "../../components/DashboardIcon";
import { getCurrentUser, logoutUser } from "../../services/auth";

const navigationItems = [
  { to: "/report", label: "Report road", icon: "pin" },
  { to: "/my-reports", label: "My Reports", icon: "file" },
  { to: "/my-requests", label: "My requests", icon: "file" },
  { to: "/my-completed-facilities", label: "Completed facilities", icon: "check" },
  { to: "/notifications", label: "Notifications", icon: "bell" },
  { to: "/profile", label: "Profile", icon: "user" },
];

const navLinkClass = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
    isActive
      ? "bg-blue-50 text-blue-800"
      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
  }`;

function UserAvatar({ user, size = "size-10" }) {
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-800`}>
      {initial}
    </span>
  );
}

function Navigation({ closeMenu }) {
  return (
    <nav aria-label="Main menu" className="space-y-1">
      {navigationItems.map((item) => (
        <NavLink
          className={navLinkClass}
          key={item.to}
          onClick={closeMenu}
          to={item.to}
        >
          <DashboardIcon className="size-5 shrink-0" name={item.icon} />
          <span>{item.label}</span>
          {item.badge && (
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
              {item.badge}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function Sidebar({ user, isOpen, closeMenu, onLogout, isSigningOut }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-xl transition-transform duration-200 md:translate-x-0 md:shadow-none ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <NavLink className="mb-9 flex items-center gap-3 rounded-xl px-2 py-1" onClick={closeMenu} to="/report">
        <span className="grid size-11 place-items-center rounded-xl bg-blue-700 text-white shadow-sm shadow-blue-900/20">
          <DashboardIcon className="size-6" name="pin" />
        </span>
        <span>
          <span className="block text-base font-bold tracking-tight text-slate-900">Road Care</span>
          <span className="mt-0.5 block text-xs text-slate-500">Community portal</span>
        </span>
      </NavLink>

      <p className="mb-2 px-3 text-[11px] font-bold tracking-[0.16em] text-slate-400">WORKSPACE</p>
      <Navigation closeMenu={closeMenu} />

      <div className="mt-auto border-t border-slate-100 pt-4">
        <div className="mb-3 flex min-w-0 items-center gap-3 px-2">
          <UserAvatar user={user} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-slate-800">
              {user?.name || "Loading account"}
            </span>
            <span className="mt-0.5 block truncate text-xs capitalize text-slate-500">
              {user?.role || "Resident"}
            </span>
          </span>
        </div>
        <button
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950 dark:hover:text-rose-300 disabled:cursor-wait disabled:opacity-60"
          disabled={isSigningOut}
          onClick={onLogout}
          type="button"
        >
          <DashboardIcon className="size-5" name="logout" />
          {isSigningOut ? "Signing out..." : "Log out"}
        </button>
      </div>
    </aside>
  );
}

function Header({ user, isMenuOpen, toggleMenu }) {
  return (
    <header className="resident-portal-header sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
      <div className="flex items-center gap-3">
        <button
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:hidden"
          onClick={toggleMenu}
          type="button"
        >
          <DashboardIcon className="size-5" name={isMenuOpen ? "close" : "menu"} />
        </button>
        <div>
          <p className="text-xs font-medium text-slate-400">Road Care / Community</p>
          <p className="mt-1 text-sm font-bold text-slate-800">Resident portal</p>
        </div>
      </div>
      <div className="hidden items-center gap-3 sm:flex">
        <span className="text-sm font-semibold text-slate-700">{user?.name || "Welcome"}</span>
        <UserAvatar size="size-9" user={user} />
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
  const navigate = useNavigate();
  const isReportPage = useLocation().pathname === "/report";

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

  return (
    <div className={`resident-portal-shell min-h-screen bg-slate-50 text-slate-900 ${isReportPage ? "report-layout" : ""}`}>
      {isMenuOpen && (
        <button aria-label="Close navigation menu" className="fixed inset-0 z-40 bg-slate-950/40 md:hidden" onClick={closeMenu} type="button" />
      )}
      <Sidebar
        closeMenu={closeMenu}
        isOpen={isMenuOpen}
        isSigningOut={isSigningOut}
        onLogout={() => !isSigningOut && setIsLogoutDialogOpen(true)}
        user={user}
      />
      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        message="You will need to sign in again to access your reports and account."
        onCancel={() => setIsLogoutDialogOpen(false)}
        onConfirm={logout}
        title="Sign out of Road Care?"
      />
      <div className="min-h-screen md:pl-72">
        <Header isMenuOpen={isMenuOpen} toggleMenu={() => setIsMenuOpen((open) => !open)} user={user} />
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-7 lg:p-9">
          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
              {error}
            </div>
          )}
          <Outlet context={{ user, setUser }} />
          <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
            A safer road network starts with your report.
          </footer>
        </main>
      </div>
    </div>
  );
}
