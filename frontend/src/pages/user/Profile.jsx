import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { updatePassword, updateProfile } from "../../services/auth";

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
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-blue-700">YOUR ACCOUNT</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Profile</h1>
        <p className="mt-2 text-sm text-slate-500">Manage your account details and password.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-24 bg-blue-800" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end gap-4">
            <span className="grid size-20 place-items-center rounded-2xl border-4 border-white bg-blue-100 text-2xl font-bold text-blue-800 shadow-sm">
              {initial}
            </span>
            <div className="pb-1">
              <h2 className="text-xl font-bold text-slate-900">{user?.name || "Loading profile..."}</h2>
              <p className="mt-1 text-sm capitalize text-slate-500">{user?.role || "Resident"}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">Profile details</h2>
          <p className="mt-1 text-sm text-slate-500">Update the name and email associated with your account.</p>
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
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
            disabled={isSavingProfile}
            type="submit"
          >
            {isSavingProfile ? "Saving changes..." : "Save profile"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">Change password</h2>
          <p className="mt-1 text-sm text-slate-500">Enter your current password to choose a new one.</p>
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
          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>
          <FormNotice isError message={passwordError} />
          <FormNotice message={passwordMessage} />
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            disabled={isSavingPassword}
            type="submit"
          >
            {isSavingPassword ? "Updating password..." : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}
