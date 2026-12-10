const User = require("../models/user");
const ApiError = require("../utils/apiError");

class AdminService {
  static getPendingManagers = async () => {
    const managers = await User.find({
      role: "MANAGER",
      approvalStatus: "PENDING",
      isDeleted: false,
    })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();

    return managers;
  };

  static reviewManager = async ({
    managerId,
    adminId,
    status,
    rejectionReason,
  }) => {
    if (!["APPROVED", "REJECTED"].includes(status)) {
      throw new ApiError(400, "Invalid approval status");
    }

    const manager = await User.findOne({
      _id: managerId,
      role: "MANAGER",
      isDeleted: false,
    });

    if (!manager) {
      throw new ApiError(404, "Manager not found");
    }

    if (manager.approvalStatus !== "PENDING") {
      throw new ApiError(400, "This Manager has already been reviewed");
    }

    manager.approvalStatus = status;

    if (status === "APPROVED") {
      manager.approvedBy = adminId;
      manager.approvedAt = new Date();
      manager.rejectedBy = null;
      manager.rejectedAt = null;
      manager.rejectionReason = null;
      manager.accountStatus = "ACTIVE";
    } else {
      if (!rejectionReason?.trim()) {
        throw new ApiError(400, "Rejection reason is required");
      }

      manager.rejectedBy = adminId;
      manager.rejectedAt = new Date();
      manager.rejectionReason = rejectionReason.trim();
      manager.accountStatus = "INACTIVE";
    }

    await manager.save();

    return manager;
  };

  static getApprovedManagers = async () => {
    return User.find({
      role: "MANAGER",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    })
      .select("name email phone department")
      .sort({ name: 1 })
      .lean();
  };

  static assignManager = async ({ userId, managerId }) => {
    const user = await User.findOne({
      _id: userId,
      role: { $in: ["COACH", "PLAYER"] },
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(404, "Coach or Player not found");
    }

    if (user.approvalStatus !== "PENDING") {
      throw new ApiError(
        400,
        "Only pending Coaches or Players can be assigned",
      );
    }

    const manager = await User.findOne({
      _id: managerId,
      role: "MANAGER",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    });

    if (!manager) {
      throw new ApiError(404, "Approved and active Manager not found");
    }

    user.managerId = manager._id;

    await user.save();

    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      managerId: user.managerId,
      approvalStatus: user.approvalStatus,
    };
  };

  static getUnassignedUsers = async () => {
    return User.find({
      role: { $in: ["COACH", "PLAYER"] },
      managerId: null,
      approvalStatus: "PENDING",
      isDeleted: false,
    })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .lean();
  };
}

module.exports = AdminService;
