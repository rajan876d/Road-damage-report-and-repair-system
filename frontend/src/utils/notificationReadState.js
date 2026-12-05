const STORAGE_KEY = "sadak-sewa-read-notification-ids";
export const NOTIFICATIONS_READ_EVENT = "sadak-sewa:notifications-read";

const getReadNotificationIds = () =>
  new Set(
    (window.localStorage.getItem(STORAGE_KEY) || "")
      .split("|")
      .filter(Boolean),
  );

export const getUnreadNotificationCount = (reports) => {
  const readIds = getReadNotificationIds();
  return reports.filter(
    (report) =>
      report.status === "Invalid" && !readIds.has(String(report._id)),
  ).length;
};

export const markNotificationsAsRead = (reports) => {
  const readIds = getReadNotificationIds();
  reports
    .filter((report) => report.status === "Invalid")
    .forEach((report) => readIds.add(String(report._id)));
  window.localStorage.setItem(STORAGE_KEY, [...readIds].join("|"));
  window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
};
