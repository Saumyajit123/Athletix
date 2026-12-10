const User = require("../../models/user");
const Team = require("../../models/team");
const ChatMessage = require("../../models/chatMessage");
const ApiError = require("../../utils/apiError");

class ChatEjsService {
  static canChat = async (currentUser, receiverId) => {
    const receiver = await User.findOne({
      _id: receiverId,
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    });

    if (!receiver) {
      throw new ApiError(404, "Chat user not found");
    }

    const senderId = currentUser._id.toString();
    const targetId = receiver._id.toString();

    if (senderId === targetId) {
      throw new ApiError(400, "You cannot chat with yourself");
    }

    const senderRole = currentUser.role;
    const receiverRole = receiver.role;

    let allowed = false;

    if (senderRole === "ADMIN" && receiverRole === "MANAGER") {
      allowed = true;
    }

    if (senderRole === "MANAGER" && receiverRole === "ADMIN") {
      allowed = true;
    }

    if (
      senderRole === "MANAGER" &&
      ["COACH", "PLAYER"].includes(receiverRole)
    ) {
      allowed = receiver.managerId?.toString() === senderId;
    }

    if (
      ["COACH", "PLAYER"].includes(senderRole) &&
      receiverRole === "MANAGER"
    ) {
      allowed = currentUser.managerId?.toString() === targetId;
    }

    if (senderRole === "COACH" && receiverRole === "PLAYER") {
      allowed = await Team.exists({
        coachId: currentUser._id,
        players: receiver._id,
        status: "ACTIVE",
      });
    }

    if (senderRole === "PLAYER" && receiverRole === "COACH") {
      allowed = await Team.exists({
        coachId: receiver._id,
        players: currentUser._id,
        status: "ACTIVE",
      });
    }

    if (!allowed) {
      throw new ApiError(403, "You are not allowed to chat with this user");
    }

    return receiver;
  };

  static getContacts = async (user) => {
    let contacts = [];

    if (user.role === "ADMIN") {
      contacts = await User.find({
        role: "MANAGER",
        approvalStatus: "APPROVED",
        accountStatus: "ACTIVE",
        isDeleted: false,
      })
        .select("name email role profileImage")
        .sort({ name: 1 })
        .lean();
    }

    if (user.role === "MANAGER") {
      contacts = await User.find({
        $or: [
          { role: "ADMIN" },
          {
            role: { $in: ["COACH", "PLAYER"] },
            managerId: user._id,
          },
        ],
        approvalStatus: "APPROVED",
        accountStatus: "ACTIVE",
        isDeleted: false,
      })
        .select("name email role profileImage")
        .sort({ role: 1, name: 1 })
        .lean();
    }

    if (user.role === "COACH") {
      const teams = await Team.find({
        coachId: user._id,
        status: "ACTIVE",
      }).select("players managerId");

      const playerIds = [
        ...new Set(
          teams.flatMap((team) => team.players.map((id) => id.toString())),
        ),
      ];

      const contactIds = [
        ...playerIds,
        ...(user.managerId ? [user.managerId] : []),
      ];

      contacts = await User.find({
        _id: { $in: contactIds },
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      })
        .select("name email role profileImage")
        .sort({ role: 1, name: 1 })
        .lean();
    }

    if (user.role === "PLAYER") {
      const teams = await Team.find({
        players: user._id,
        status: "ACTIVE",
      }).select("coachId");

      const coachIds = teams.map((team) => team.coachId.toString());

      const contactIds = [
        ...new Set([
          ...coachIds,
          ...(user.managerId ? [user.managerId.toString()] : []),
        ]),
      ];

      contacts = await User.find({
        _id: { $in: contactIds },
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      })
        .select("name email role profileImage")
        .sort({ role: 1, name: 1 })
        .lean();
    }

    return contacts;
  };

  static getMessages = async (user, receiverId) => {
    await this.canChat(user, receiverId);

    const messages = await ChatMessage.find({
      $or: [
        {
          senderId: user._id,
          receiverId,
        },
        {
          senderId: receiverId,
          receiverId: user._id,
        },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    await ChatMessage.updateMany(
      {
        senderId: receiverId,
        receiverId: user._id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );

    return messages;
  };

  static sendMessage = async (user, receiverId, message) => {
    const receiver = await this.canChat(user, receiverId);

    if (!message || !message.trim()) {
      throw new ApiError(400, "Message cannot be empty");
    }

    if (message.trim().length > 2000) {
      throw new ApiError(400, "Message cannot exceed 2000 characters");
    }

    const chatMessage = await ChatMessage.create({
      senderId: user._id,
      receiverId: receiver._id,
      message: message.trim(),
    });

    return chatMessage;
  };

  static getUnreadCount = async (userId) => {
    return ChatMessage.countDocuments({
      receiverId: userId,
      isRead: false,
    });
  };

  static getRecentMessages = async (userId) => {
    const messages = await ChatMessage.aggregate([
      {
        $match: {
          $or: [{ senderId: userId }, { receiverId: userId }],
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ["$senderId", userId] }, "$receiverId", "$senderId"],
          },
          message: { $first: "$message" },
          createdAt: { $first: "$createdAt" },
          senderId: { $first: "$senderId" },
          receiverId: { $first: "$receiverId" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "contact",
        },
      },
      {
        $unwind: "$contact",
      },
      {
        $project: {
          message: 1,
          createdAt: 1,
          senderId: 1,
          receiverId: 1,
          "contact.name": 1,
          "contact.role": 1,
          "contact.profileImage": 1,
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
    ]);

    return messages;
  };

  static markMessagesRead = async (user, senderId) => {
    await this.canChat(user, senderId);

    const result = await ChatMessage.updateMany(
      {
        senderId,
        receiverId: user._id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );

    return {
      modifiedCount: result.modifiedCount,
    };
  };
}

module.exports = ChatEjsService;
