const express = require("express");
const router = express.Router();

const NotificationController = require("../../controllers/APIs/notificationController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  notificationListSchema,
  notificationIdSchema,
} = require("../../validations/notificationValidation");

const allRoles = ["ADMIN", "MANAGER", "COACH", "PLAYER"];



router.get(
  "/notifications",
  AuthMiddleware.protect,
  roleMiddleware(...allRoles),
  Validation.validate(notificationListSchema),
  NotificationController.getAllNotifications,
);

router.get(
  "/notifications/unread-count",
  AuthMiddleware.protect,
  roleMiddleware(...allRoles),
  NotificationController.unreadCount,
);

router.put(
  "/notifications/read/:notificationId",
  AuthMiddleware.protect,
  roleMiddleware(...allRoles),
  Validation.validate(notificationIdSchema),
  NotificationController.markNotificationRead,
);

router.put(
  "/notifications/read-all",
  AuthMiddleware.protect,
  roleMiddleware(...allRoles),
  NotificationController.markAllNotificationsRead,
);

router.delete(
  "/notifications/:notificationId",
  AuthMiddleware.protect,
  roleMiddleware(...allRoles),
  Validation.validate(notificationIdSchema),
  NotificationController.deleteNotification,
);

module.exports = router;
