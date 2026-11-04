import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { updatePassword, updateProfile } from "../../services/auth";
import DashboardIcon from "../../components/DashboardIcon";

const inputClassName =
  "mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
const labelClassName = "block text-sm font-semibold text-slate-700";

function FormNotice({ message, isError = false }) {
  if (!message) return null;

  return (
    <p
      className={`rounded-xl border px-4 py-3 text-sm ${
        isError
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
      role={isError ? "alert" : "status"}
    >
      {message}
    </p>
  );
}

export default function Profile() {
  const { user, setUser } = useOutletContext();
  const [name, setName] = useState(null);
  const [email, setEmail] = useState(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileMessage("");
    setProfileError("");
    setIsSavingProfile(true);

    try {
      const updatedUser = await updateProfile({
        name: (name ?? user?.name ?? "").trim(),
        email: (email ?? user?.email ?? "").trim(),
      });
      setUser(updatedUser);
      setName(updatedUser.name);
      setEmail(updatedUser.email);
      setProfileMessage("Your profile details have been updated.");
    } catch (requestError) {
      setProfileError(
        requestError instanceof Error ? requestError.message : "Unable to update your profile.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setIsSavingPassword(true);
    try {
      const result = await updatePassword({ currentPassword, newPassword });
      setPasswordMessage(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setPasswordError(
        requestError instanceof Error ? requestError.message : "Unable to update your password.",
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-blue-700">YOUR ACCOUNT</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Profile settings</h1>
        <p className="mt-2 text-sm text-slate-500">Keep your account details current and secure.</p>
      </div>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 px-5 py-7 text-white shadow-xl shadow-blue-900/10 sm:px-8 sm:py-8">
        <div className="absolute -right-10 -top-20 size-64 rounded-full border-[24px] border-white/5" />
        <div className="absolute -bottom-28 right-28 size-64 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="grid size-20 shrink-0 place-items-center rounded-3xl border-4 border-white/20 bg-white/15 text-3xl font-bold shadow-lg backdrop-blur-sm">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Community member</p>
            <h2 className="truncate text-2xl font-bold sm:text-3xl">{user?.name || "Loading profile..."}</h2>
            <p className="mt-1 truncate text-sm text-blue-100">{user?.email || "Loading email..."}</p>
          </div>
          <div className="ml-auto hidden items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-blue-100 backdrop-blur-sm sm:flex">
            <DashboardIcon className="size-4" name="user" />
            {user?.role || "Resident"}
          </div>
        </div>
        <div className="relative mt-7 grid gap-3 border-t border-white/15 pt-5 text-xs text-blue-100 sm:grid-cols-3">
          <div><p className="font-bold text-white">Report</p><p className="mt-1">Help improve local roads</p></div>
          <div><p className="font-bold text-white">Stay informed</p><p className="mt-1">Track your submitted reports</p></div>
          <div><p className="font-bold text-white">Stay secure</p><p className="mt-1">Protect your account access</p></div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <DashboardIcon className="size-5" name="user" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Personal details</h2>
            <p className="mt-1 text-sm text-slate-500">Update the name and email associated with your account.</p>
          </div>
        </div>
        <form className="space-y-4" onSubmit={handleProfileSubmit}>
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
          <FormNotice isError message={profileError} />
          <FormNotice message={profileMessage} />
          <button
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
            disabled={isSavingProfile}
            type="submit"
          >
            {isSavingProfile ? "Saving changes..." : "Save profile"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <DashboardIcon className="size-5" name="check" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Account security</h2>
            <p className="mt-1 text-sm text-slate-500">Use a strong password to protect your account.</p>
          </div>
        </div>
        <form className="space-y-4" onSubmit={handlePasswordSubmit}>
          <label className={labelClassName}>
            Current password
            <input
              autoComplete="current-password"
              className={inputClassName}
              minLength={1}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              type="password"
              value={currentPassword}
            />
          </label>
          <label className={labelClassName}>
            New password
            <input
              autoComplete="new-password"
              className={inputClassName}
              minLength={6}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              type="password"
              value={newPassword}
            />
          </label>
          <label className={labelClassName}>
            Confirm new password
            <input
              autoComplete="new-password"
              className={inputClassName}
              minLength={6}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
            />
          </label>
          <FormNotice isError message={passwordError} />
          <FormNotice message={passwordMessage} />
          <button
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            disabled={isSavingPassword}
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
