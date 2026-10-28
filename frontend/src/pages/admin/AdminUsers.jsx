import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { deleteAdminUser, getAdminUsers } from "../../services/adminUsers";

const formatDate = (date) => {
  if (!date) return "Unavailable";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? "Unavailable" : parsedDate.toLocaleDateString();
};

export default function AdminUsers() {
  const { user: currentAdmin } = useOutletContext();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [deletingUserId, setDeletingUserId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let isMounted = true;

    getAdminUsers()
      .then((userList) => {
        if (!isMounted) return;
        setUsers(userList);
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load users.");
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) =>
      `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query),
    );
  }, [search, users]);

  const handleDelete = async (user) => {
    if (String(user._id) === String(currentAdmin?._id)) {
      setError("You cannot delete your own account.");
      return;
    }
    if (!window.confirm(`Delete ${user.name} (${user.email})? This cannot be undone.`)) return;

    setError("");
    setNotice("");
    setDeletingUserId(user._id);
    try {
      await deleteAdminUser(user._id);
      setUsers((currentUsers) => currentUsers.filter((item) => item._id !== user._id));
      setNotice(`${user.name} was deleted.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete this user.");
    } finally {
      setDeletingUserId("");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMINISTRATION</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage users
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            View registered accounts and remove users when needed.
          </p>
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800">
          {users.length} {users.length === 1 ? "user" : "users"}
        </span>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {notice}
        </div>
      )}

      <section aria-label="Registered users" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-800">User accounts</h2>
            <p className="mt-1 text-xs text-slate-500">Search by name, email, or role.</p>
          </div>
          <label className="w-full sm:w-72">
            <span className="sr-only">Search users</span>
            <input
              className="min-h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users"
              type="search"
              value={search}
            />
          </label>
        </div>

        {isLoading ? (
          <p aria-live="polite" className="px-5 py-12 text-center text-sm font-medium text-slate-500">
            Loading users...
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            {users.length === 0 ? "No registered users." : "No users match your search."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3" scope="col">User</th>
                  <th className="px-5 py-3" scope="col">Role</th>
                  <th className="px-5 py-3" scope="col">Joined</th>
                  <th className="px-5 py-3 text-right" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isCurrentAdmin = String(user._id) === String(currentAdmin?._id);
                  return (
                    <tr className="hover:bg-slate-50/70" key={user._id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {user.name}{isCurrentAdmin && <span className="ml-2 text-xs font-medium text-indigo-700">(You)</span>}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{formatDate(user.createdAt)}</td>
                      <td className="px-5 py-4 text-right">
                        <button
                          className="min-h-9 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={isCurrentAdmin || deletingUserId === user._id}
                          onClick={() => handleDelete(user)}
                          title={isCurrentAdmin ? "You cannot delete your own account." : undefined}
                          type="button"
                        >
                          {deletingUserId === user._id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
