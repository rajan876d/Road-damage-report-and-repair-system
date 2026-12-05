import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { updatePassword, updateProfile } from "../../services/auth";
import DashboardIcon from "../../components/DashboardIcon";

const inputClassName =
  "mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
const labelClassName = "block text-sm font-semibold text-slate-700";

export default function Profile() {
  const { user, setUser, myReports } = useOutletContext();
  const [name, setName] = useState(null);
  const [email, setEmail] = useState(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const passwordsMatch =
    !confirmPassword || newPassword === confirmPassword;
  const hasProfileChanges =
    (name ?? user?.name ?? "").trim() !== (user?.name ?? "").trim() ||
    (email ?? user?.email ?? "").trim() !== (user?.email ?? "").trim();
  const passwordStrength = getPasswordStrength(newPassword);
  const reportsSubmitted = Array.isArray(myReports) ? myReports.length : null;
  const reportsResolved = Array.isArray(myReports)
    ? myReports.filter((report) => report.status === "Fixed").length
    : null;

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setIsSavingProfile(true);

    try {
      const updatedUser = await updateProfile({
        name: (name ?? user?.name ?? "").trim(),
        email: (email ?? user?.email ?? "").trim(),
      });
      setUser(updatedUser);
      setName(updatedUser.name);
      setEmail(updatedUser.email);
      toast.success("Profile updated");
    } catch (requestError) {
      toast.error(
        requestError instanceof Error ? requestError.message : "Unable to update your profile.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    setIsSavingPassword(true);
    try {
      await updatePassword({ currentPassword, newPassword });
      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      toast.error(
        requestError instanceof Error ? requestError.message : "Unable to update your password.",
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-7 pb-5">
      <Toaster
        position="top-right"
        toastOptions={{ duration: 3200 }}
      />
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Profile settings</h1>
        <p className="mt-2 text-sm text-slate-500">Keep your account details current and secure.</p>
      </div>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 px-5 py-7 text-white shadow-xl shadow-blue-900/10 sm:px-8 sm:py-8">
        <div aria-hidden="true" className="pointer-events-none absolute right-6 top-5 size-36 rounded-full border border-white/[0.08] sm:right-10 sm:top-7 sm:size-44" />
        <div aria-hidden="true" className="pointer-events-none absolute right-12 top-11 size-24 rounded-full border border-white/[0.06] sm:right-[4.5rem] sm:top-12 sm:size-32" />
        <div className="relative z-10 flex flex-wrap items-center gap-5">
          <span className="grid size-20 shrink-0 place-items-center rounded-3xl border-4 border-white/20 bg-white/15 text-3xl font-bold shadow-lg backdrop-blur-sm">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Community member</p>
            <h2 className="truncate text-2xl font-bold sm:text-3xl">{user?.name || "Loading profile..."}</h2>
            <p className="mt-1 truncate text-sm text-blue-100">{user?.email || "Loading email..."}</p>
          </div>
        </div>
        <div className="relative z-10 mt-7 grid grid-cols-2 gap-3 border-t border-white/15 pt-5">
          <ProfileStat label="Reports submitted" value={reportsSubmitted ?? "–"} />
          <ProfileStat label="Reports resolved" value={reportsResolved ?? "–"} />
        </div>
      </section>

      <div className="grid items-stretch gap-6 lg:grid-cols-2">
      <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <DashboardIcon className="size-5" name="user" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Personal details</h2>
            <p className="mt-1 text-sm text-slate-500">Update the name and email associated with your account.</p>
          </div>
        </div>
        <form className="flex flex-1 flex-col gap-4" onSubmit={handleProfileSubmit}>
          <label className={labelClassName}>
            Full name
            <input
              autoComplete="name"
              className={inputClassName}
              minLength={5}
              onChange={(event) => setName(event.target.value)}
              required
              value={name ?? user?.name ?? ""}
            />
          </label>
          <label className={labelClassName}>
            Email address
            <input
              autoComplete="email"
              className={inputClassName}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email ?? user?.email ?? ""}
            />
          </label>
          <button
            className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:self-end"
            disabled={isSavingProfile || !hasProfileChanges}
            type="submit"
          >
            {isSavingProfile ? "Saving changes..." : "Save profile"}
          </button>
        </form>
      </section>

      <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <DashboardIcon className="size-5" name="lock" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Account security</h2>
            <p className="mt-1 text-sm text-slate-500">Use a strong password you don't use anywhere else.</p>
          </div>
        </div>
        <form className="flex flex-1 flex-col gap-4" onSubmit={handlePasswordSubmit}>
          <label className={labelClassName}>
            Current password
            <PasswordField
              autoComplete="current-password"
              minLength={1}
              onChange={setCurrentPassword}
              showPassword={showCurrentPassword}
              togglePassword={() => setShowCurrentPassword((visible) => !visible)}
              value={currentPassword}
            />
          </label>
          <label className={labelClassName}>
            New password
            <PasswordField
              autoComplete="new-password"
              minLength={6}
              onChange={setNewPassword}
              showPassword={showNewPassword}
              togglePassword={() => setShowNewPassword((visible) => !visible)}
              value={newPassword}
            />
            <PasswordStrength strength={passwordStrength} />
            <p className="mt-1 text-xs font-normal text-slate-500">At least 8 characters, including a number.</p>
          </label>
          <label className={labelClassName}>
            Confirm new password
            <PasswordField
              autoComplete="new-password"
              minLength={6}
              onChange={setConfirmPassword}
              showPassword={showConfirmPassword}
              togglePassword={() => setShowConfirmPassword((visible) => !visible)}
              value={confirmPassword}
            />
            {!passwordsMatch && (
              <span className="mt-1 block text-xs font-medium text-rose-600" role="alert">
                New password and confirmation do not match.
              </span>
            )}
          </label>
          <button
            className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:self-end"
            disabled={
              isSavingPassword ||
              !currentPassword ||
              newPassword.length < 6 ||
              !confirmPassword ||
              !passwordsMatch
            }
            type="submit"
          >
            {isSavingPassword ? "Updating password..." : "Update password"}
          </button>
        </form>
      </section>
      </div>
    </div>
  );
}

function ProfileStat({ label, value, className = "" }) {
  return (
    <div className={`min-w-0 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-3 sm:px-4 ${className}`}>
      <p className="truncate text-2xl font-bold leading-tight text-white sm:text-3xl">
        {value}
      </p>
      <p className="mt-1 text-xs font-medium leading-5 text-blue-100 sm:text-sm">
        {label}
      </p>
    </div>
  );
}

function PasswordField({
  autoComplete,
  minLength,
  onChange,
  showPassword,
  togglePassword,
  value,
}) {
  const VisibilityIcon = showPassword ? EyeOff : Eye;

  return (
    <span className="relative mt-2 block">
      <input
        autoComplete={autoComplete}
        className={`${inputClassName} mt-0 pr-12`}
        minLength={minLength}
        onChange={(event) => onChange(event.target.value)}
        required
        type={showPassword ? "text" : "password"}
        value={value}
      />
      <button
        aria-label={showPassword ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        onClick={togglePassword}
        type="button"
      >
        <VisibilityIcon aria-hidden="true" className="size-4" />
      </button>
    </span>
  );
}

function getPasswordStrength(password) {
  if (!password) return { level: 0, label: "" };
  if (password.length < 8 || !/\d/.test(password)) {
    return { level: 1, label: "Weak" };
  }
  if (
    password.length >= 12 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[^a-zA-Z0-9]/.test(password)
  ) {
    return { level: 3, label: "Strong" };
  }
  return { level: 2, label: "Okay" };
}

function PasswordStrength({ strength }) {
  const barColors = ["bg-rose-500", "bg-amber-500", "bg-emerald-500"];

  return (
    <div aria-live="polite" className="mt-2">
      <div aria-label={`Password strength: ${strength.label || "empty"}`} className="flex gap-1.5">
        {barColors.map((color, index) => (
          <span
            className={`h-1.5 flex-1 rounded-full ${
              strength.level > index ? color : "bg-slate-200"
            }`}
            key={color}
          />
        ))}
      </div>
      {strength.label && (
        <p className="mt-1 text-xs font-medium text-slate-500">
          Strength: <span className="text-slate-700">{strength.label}</span>
        </p>
      )}
    </div>
  );
}

