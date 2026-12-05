const readResponse = async (response) => {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "The request could not be completed.");
  }

  return data;
};

export const getNotifications = async () =>
  readResponse(await fetch("/api/notifications", { credentials: "include" }));

export const getUnreadNotificationCount = async () =>
  readResponse(
    await fetch("/api/notifications/unread-count", { credentials: "include" }),
  );

export const markNotificationAsRead = async (notificationId) =>
  readResponse(
    await fetch(`/api/notifications/${notificationId}/read`, {
      method: "PATCH",
      credentials: "include",
    }),
  );

export const markAllNotificationsAsRead = async () =>
  readResponse(
    await fetch("/api/notifications/read-all", {
      method: "PATCH",
      credentials: "include",
    }),
  );
