import { useEffect, useState } from "react";
import DashboardIcon from "../../components/DashboardIcon";
import {
  getNotifications,
  markAllNotificationsAsRead,
} from "../../services/notifications";
import { NOTIFICATIONS_READ_EVENT } from "../../utils/notificationReadState";

const damageTypeLabels = {
  pothole: "Pothole",
  crack: "Cracks",
  broken_edge: "Broken edge",
  waterlogging: "Water logging",
  other: "Other",
  zebra_crossing: "Zebra crossing",
  traffic_sign: "Traffic sign",
  footpath: "Footpath",
  divider: "Divider",
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleString();
};

const getReportType = (report) =>
  damageTypeLabels[report.otherType] ||
  damageTypeLabels[report.damageType] ||
  report.damageType;

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    getNotifications()
      .then(({ notifications: storedNotifications }) => {
        if (isMounted) {
          setNotifications(
            storedNotifications.map((notification) => {
              const issue = notification.issue;
              return {
                id: notification._id,
                type: notification.type,
                title: notification.title,
                detail: issue
                  ? `${issue.locationName || "Location not provided"} · ${getReportType(issue)}`
                  : "Road damage report",
                message: notification.message,
                time: formatDate(notification.createdAt),
              };
            }),
          );
          markAllNotificationsAsRead()
            .then(() => {
              window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
            })
            .catch(() => {});
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load notifications.",
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-blue-700">STAY IN THE LOOP</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Notifications
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Messages and updates about your reports.
        </p>
      </div>

      {error && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-800">Recent activity</h2>
        </div>
        {isLoading ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            Loading notifications...
          </p>
        ) : notifications.length ? (
          <div className="divide-y divide-slate-100">
            {notifications.map((notification) => (
              <article
                className={`flex gap-4 px-5 py-5 sm:px-6 ${
                  notification.type === "fixed"
                    ? "bg-emerald-50/60"
                    : notification.type === "rejected"
                      ? "bg-rose-50/40"
                      : "bg-slate-50/50"
                }`}
                key={notification.id}
              >
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-xl ${
                    notification.type === "fixed"
                      ? "bg-emerald-100 text-emerald-700"
                      : notification.type === "rejected"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-blue-100 text-blue-700"
                  }`}
                >
                  <DashboardIcon className="size-5" name="bell" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {notification.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">{notification.detail}</p>
                  <p
                    className={`mt-2 whitespace-pre-wrap text-sm ${
                      notification.type === "fixed"
                        ? "text-emerald-800"
                        : notification.type === "rejected"
                          ? "text-rose-800"
                          : "text-slate-700"
                    }`}
                  >
                    {notification.message}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">{notification.time}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            You have no report messages yet.
          </p>
        )}
      </section>
    </div>
  );
}
