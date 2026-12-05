import notificationService from "../services/notification.service.js";

const getNotifications = async (req, res) => {
  try {
    res.status(200).json(await notificationService.getNotifications(req.user.id));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getUnreadCount = async (req, res) => {
  try {
    res.status(200).json({
      unreadCount: await notificationService.getUnreadCount(req.user.id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const markAsRead = async (req, res) => {
  try {
    res.status(200).json(
      await notificationService.markAsRead(req.params.id, req.user.id),
    );
  } catch (err) {
    const status = err.message === "Notification not found" ? 404 : 400;
    res.status(status).json({ message: err.message });
  }
};

const markAllAsRead = async (req, res) => {
  try {
    const result = await notificationService.markAllAsRead(req.user.id);
    res.status(200).json({ unreadCount: 0, modifiedCount: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export default {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
