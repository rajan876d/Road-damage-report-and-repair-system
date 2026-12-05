import Notification from "../models/notification.js";

const getNotifications = async (userId) => {
  const notifications = await Notification.find({ user: userId })
    .populate({ path: "issue", select: "locationName damageType otherType status" })
    .sort({ createdAt: -1 })
    .lean();
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  return { notifications, unreadCount };
};

const getUnreadCount = async (userId) =>
  Notification.countDocuments({ user: userId, read: false });

const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { read: true },
    { new: true },
  );
  if (!notification) throw new Error("Notification not found");
  return notification;
};

const markAllAsRead = async (userId) =>
  Notification.updateMany({ user: userId, read: false }, { read: true });

export default {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
