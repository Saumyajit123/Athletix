const User = require("../../models/user");
const Team = require("../../models/team");
const Tournament = require("../../models/tournament");
const Match = require("../../models/match");

class ReportEjsService {
  static async getDashboardReport() {
    const [
      totalUsers,
      managers,
      coaches,
      players,
      activeUsers,
      pendingUsers,
      totalTeams,
      activeTeams,
      totalTournaments,
      totalMatches,
      completedMatches,
      liveMatches,
      recentUsers,
      tournamentStatuses,
      matchStatuses,
    ] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true } }),
      User.countDocuments({ role: "MANAGER", isDeleted: { $ne: true } }),
      User.countDocuments({ role: "COACH", isDeleted: { $ne: true } }),
      User.countDocuments({ role: "PLAYER", isDeleted: { $ne: true } }),
      User.countDocuments({
        accountStatus: "ACTIVE",
        isDeleted: { $ne: true },
      }),
      User.countDocuments({
        approvalStatus: "PENDING",
        isDeleted: { $ne: true },
      }),
      Team.countDocuments({}),
      Team.countDocuments({ status: "ACTIVE" }),
      Tournament.countDocuments({}),
      Match.countDocuments({}),
      Match.countDocuments({ status: "COMPLETED" }),
      Match.countDocuments({ status: "LIVE" }),

      User.find({ isDeleted: { $ne: true } })
        .select("name email role accountStatus createdAt")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),

      Tournament.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      Match.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return {
      users: {
        total: totalUsers,
        managers,
        coaches,
        players,
        active: activeUsers,
        pending: pendingUsers,
      },
      teams: {
        total: totalTeams,
        active: activeTeams,
      },
      tournaments: {
        total: totalTournaments,
        statuses: tournamentStatuses,
      },
      matches: {
        total: totalMatches,
        completed: completedMatches,
        live: liveMatches,
        statuses: matchStatuses,
      },
      recentUsers,
    };
  }
}

module.exports = ReportEjsService;
