import express from "express";
import auth from "../middleware/auth.js";
import notificationController from "../controllers/notification.controller.js";

const router = express.Router();

router.get("/", auth, notificationController.getNotifications);
router.get("/unread-count", auth, notificationController.getUnreadCount);
router.patch("/read-all", auth, notificationController.markAllAsRead);
router.patch("/:id/read", auth, notificationController.markAsRead);

export default router;
