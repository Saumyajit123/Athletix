const Notification = require("../models/notification");
const User = require("../models/user");
const ApiError = require("../utils/apiError");
const { getIO } = require("../socket/socket");

class NotificationService {
  static createNotification = async ({
    recipientId,
    senderId = null,
    title,
    message,
    type,
    priority = "MEDIUM",
    data = {},
  }) => {
    const recipient = await User.findOne({
      _id: recipientId,
      isDeleted: false,
    }).select("_id");

    if (!recipient) {
      throw new ApiError(404, "Notification recipient not found");
    }

    const notification = await Notification.create({
      recipientId,
      senderId,
      title,
      message,
      type,
      priority,
      data,
    });

    const io = getIO();

    io.to(`user:${recipientId}`).emit("notification:new", notification);

    const unreadCount = await Notification.countDocuments({
      recipientId,
      isRead: false,
    });

    io.to(`user:${recipientId}`).emit("notification:unread-count", {
      unreadCount,
    });

    return notification;
  };

  static senNotifications = async ({
    recipientIds,
    senderId = null,
    title,
    message,
    type,
    priority = "MEDIUM",
    data = {},
  }) => {
    const uniqueRecipientIds = [
      ...new Set(recipientIds.map((id) => id.toString())),
    ];

    if (!uniqueRecipientIds.length) {
      return [];
    }

    const notifications = await Notification.insertMany(
      uniqueRecipientIds.map((recipientId) => ({
        recipientId,
        senderId,
        title,
        message,
        type,
        priority,
        data,
      })),
    );

    const io = getIO();

    for (const notification of notifications) {
      const recipientId = notification.recipientId.toString();

      io.to(`user:${recipientId}`).emit("notification:new", notification);
    }

    for (const recipientId of uniqueRecipientIds) {
      const unreadCount = await Norification.countDocuments({
        recipientId,
        isRead: false,
      });

      io.to(`user:${recipientId}`).emit("notification:unread-count", {
        unreadCount,
      });
    }

    return notifications;
  };

  static notifyRole = async ({
    role,
    senderId = null,
    title,
    message,
    type,
    priority = "MEDIUM",
    data = {},
  }) => {
    const users = await User.find({
      role,
      accountStatus: "ACTIVE",
      isDeleted: false,
    }).select("_id");

    const recipientIds = users.map((user) => user._id);

    return this.senNotifications({
      recipientIds,
      senderId,
      title,
      message,
      type,
      priority,
      data,
    });
  };

  static getAllNotifications = async ({
    userId,
    page = 1,
    limit = 10,
    unreadOnly = false,
  }) => {
    const filter = {
      recipientId: userId,
    };

    if (unreadOnly) {
      filter.isRead = false;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),

      Notification.countDocuments(filter),

      Notification.countDocuments({
        recipientId: userId,
        isRead: false,
      }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  };

  static markNotificationRead = async ({ notificationId, userId }) => {
    const notification = await Notification.findOne({
      _id: notificationId,
      recipientId: userId,
    });

    if (!notification) {
      throw new ApiError(404, "Notification not found");
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();

      await notification.save();
    }

    const unreadCount = await Notification.countDocuments({
      recipientId: userId,
      isRead: false,
    });

    const io = getIo();

    io.to(`user:${userId}`).emit("notification:read", {
      notificationId: notification._id,
      readAt: notification.readAt,
    });

    io.to(`user:${userId}`).emit("notification:unread-count", {
      unreadCount,
    });

    return {
      notification,
      unreadCount,
    };
  };

  static markAllNotificationsRead = async (userId) => {
    await Notification.updateMany(
      {
        recipientId: userId,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );

    const io = getIO();

    io.to(`user:${userId}`).emit("notification:all-read", {
      success: true,
    });

    io.to(`user:${userId}`).emit("notification:unread-count", {
      unreadCount: 0,
    });

    return {
      unreadCount: 0,
    };
  };

  static deleteNotification = async ({ notificationId, userId }) => {
    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      recipientId: userId,
    });

    if (!notification) {
      throw new ApiError(404, "Notification not found");
    }

    const unreadCount = await Notification.countDocuments({
      recipientId: userId,
      isRead: false,
    });

    const io = getIO();

    io.to(`user:${userId}`).emit("notification:deleted", {
      notificationId,
    });

    io.to(`user:${userId}`).emit("notification:unread-count", {
      unreadCount,
    });

    return {
      notificationId,
      unreadCount,
    };
  };

  static getUnreadCount = async (userId) => {
    const unreadCount = await Notification.countDocuments({
      recipientId: userId,
      isRead: false,
    });

    return unreadCount;
  };
}

module.exports = NotificationService;
