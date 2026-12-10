const User = require("../../models/user");
const Team = require("../../models/team");

class UserDirectoryEjsService {
  static escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  static async getUsers(type, user, query = {}) {
    const role = String(user.role || "").toUpperCase();
    const roleMap = {
      managers: "MANAGER",
      coaches: "COACH",
      players: "PLAYER",
    };

    const targetRole = roleMap[type];

    if (!targetRole) {
      throw new Error("Invalid user directory");
    }

    const filter = {
      role: targetRole,
      isDeleted: { $ne: true },
    };

    // Admin can view all users of the selected role.
    // Managers can only view their assigned Coaches and Players.
    if (role === "MANAGER") {
      filter.managerId = user._id;
    }

    // Coaches can only view players in their own teams.
    if (role === "COACH" && type === "players") {
      const teams = await Team.find({
        coachId: user._id,
      })
        .select("players")
        .lean();

      const playerIds = [
        ...new Set(
          teams.flatMap((team) =>
            (team.players || []).map((id) => id.toString()),
          ),
        ),
      ];

      filter._id = { $in: playerIds };
    }

    if (query.search && query.search.trim()) {
      const search = this.escapeRegex(query.search.trim());

      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    if (["ACTIVE", "INACTIVE", "BLOCKED"].includes(query.status)) {
      filter.accountStatus = query.status;
    }

    if (["PENDING", "APPROVED", "REJECTED"].includes(query.approval)) {
      filter.approvalStatus = query.approval;
    }

    const page = Math.max(1, Number(query.page) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const [users, total, active, pending] = await Promise.all([
      User.find(filter)
        .select("-passwordHash")
        .populate("managerId", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),

      User.countDocuments({
        ...filter,
        accountStatus: "ACTIVE",
      }),

      User.countDocuments({
        ...filter,
        approvalStatus: "PENDING",
      }),
    ]);

    return {
      users,
      stats: {
        total,
        active,
        pending,
      },
      filters: {
        search: query.search || "",
        status: query.status || "",
        approval: query.approval || "",
      },
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        total,
      },
      type,
    };
  }
}

module.exports = UserDirectoryEjsService;
