const User = require("../models/user");
const ApiError = require("../utils/apiError");

class ManagerService {
  static getPendingUsers = async (managerId) => {
    const users = await User.find({
      managerId,
      role: { $in: ["COACH", "PLAYER"] },
      approvalStatus: "PENDING",
      isDeleted: false,
    })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();

    return users;
  };

  static getAllAssignedUsers = async (managerId) => {
    return User.find({
      managerId,
      role: { $in: ["COACH", "PLAYER"] },
      isDeleted: false,
    })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
  };

  static reviewUser = async ({
    userId,
    managerId,
    status,
    rejectionReason,
  }) => {
    if (!["APPROVED", "REJECTED"].includes(status)) {
      throw new ApiError(400, "Invalid approval status");
    }

    const user = await User.findOne({
      _id: userId,
      managerId,
      role: { $in: ["COACH", "PLAYER"] },
      approvalStatus: "PENDING",
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(
        404,
        "Pending Coach or Player not found under this Manager",
      );
    }

    if (status === "REJECTED" && !rejectionReason?.trim()) {
      throw new ApiError(400, "Rejection reason is required");
    }

    user.approvalStatus = status;

    if (status === "APPROVED") {
      user.approvedBy = managerId;
      user.approvedAt = new Date();
      user.rejectedBy = null;
      user.rejectedAt = null;
      user.rejectionReason = null;
      user.accountStatus = "ACTIVE";
    } else {
      user.rejectedBy = managerId;
      user.rejectedAt = new Date();
      user.rejectionReason = rejectionReason.trim();
      user.accountStatus = "INACTIVE";
    }

    await user.save();

    return user;
  };

  static getApprovedCoaches = async (managerId) => {
    return User.find({
      managerId,
      role: "COACH",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
  };

  static getApprovedPlayers = async (managerId) => {
    return User.find({
      managerId,
      role: "PLAYER",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
  };
}

module.exports = ManagerService;
