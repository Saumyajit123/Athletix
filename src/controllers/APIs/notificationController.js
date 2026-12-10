const NotificationService = require("../../services/notificationService");

class NotificationController {
  static getAllNotifications = async (req, res, next) => {
    try {
      const result = await NotificationService.getAllNotifications({
        userId: req.user._id,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Notifications fetched successfully",
        data: result.notifications,
        unreadCount: result.unreadCount,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static unreadCount = async (req, res, next) => {
    try {
      const unreadCount = await NotificationService.getUnreadCount(
        req.user._id,
      );

      return res.status(200).json({
        sucess: true,
        message: "Unread notification count fetched successfully",
        data: {
          unreadCount,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  static markNotificationRead = async (req, res, next) => {
    try {
      const result = await NotificationService.markNotificationRead({
        notificationId: req.params.notificationId,
        userId: req.user._id,
      });

      return res.status(200).json({
        success: true,
        message: "Notification marked as read",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static markAllNotificationsRead = async (req, res, next) => {
    try {
      const result = await NotificationService.markAllNotificationsRead(
        req.user._id,
      );

      return res.status(200).json({
        success: true,
        message: "All notifications marked as read",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteNotification = async (req, res, next) => {
    try {
      const result = await NotificationService.deleteNotification({
        notificationId: req.params.notificationId,
        userId: req.user._id,
      });

      return res.status(200).json({
        success: true,
        message: "Notification deleted successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = NotificationController;
