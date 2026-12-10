const User = require("../models/user");
const Team = require("../models/team");
const Tournament = require("../models/tournament");
const Match = require("../models/match");

class DashboardService {
  static getAdminDashboard = async () => {
    const now = new Date();

    const [
      totalUsers,
      totalPlayers,
      totalCoaches,
      totalManagers,
      activeUsers,
      pendingApprovals,
      totalTeams,
      activeTeams,
      totalTournaments,
      upcomingTournaments,
      ongoingTournaments,
      completedTournaments,
      totalMatches,
      completedMatches,
      upcomingMatches,
      liveMatches,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments({
        isDeleted: false,
      }),

      User.countDocuments({
        role: "PLAYER",
        isDeleted: false,
      }),

      User.countDocuments({
        role: "COACH",
        isDeleted: false,
      }),

      User.countDocuments({
        role: "MANAGER",
        isDeleted: false,
      }),

      User.countDocuments({
        accountStatus: "ACTIVE",
        isDeleted: false,
      }),

      User.countDocuments({
        approvalStatus: "PENDING",
        isDeleted: false,
        role: {
          $in: ["MANAGER", "COACH", "PLAYER"],
        },
      }),

      Team.countDocuments({}),

      Team.countDocuments({
        status: "ACTIVE",
      }),

      Tournament.countDocuments({}),

      Tournament.countDocuments({
        status: "APPROVED",
        startDate: { $gt: now },
      }),

      Tournament.countDocuments({
        status: "ONGOING",
      }),

      Tournament.countDocuments({
        status: "COMPLETED",
      }),

      Match.countDocuments({}),

      Match.countDocuments({
        status: "COMPLETED",
      }),

      Match.countDocuments({
        status: "SCHEDULED",
        scheduledAt: { $gte: now },
      }),

      Match.countDocuments({
        status: "LIVE",
      }),

      User.find({
        isDeleted: false,
      })
        .select("name email role accountStatus approvalStatus createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    return {
      users: {
        total: totalUsers,
        players: totalPlayers,
        coaches: totalCoaches,
        managers: totalManagers,
        active: activeUsers,
        pendingApprovals,
      },

      teams: {
        total: totalTeams,
        active: activeTeams,
      },

      tournaments: {
        total: totalTournaments,
        upcoming: upcomingTournaments,
        ongoing: ongoingTournaments,
        completed: completedTournaments,
      },

      matches: {
        total: totalMatches,
        completed: completedMatches,
        upcoming: upcomingMatches,
        live: liveMatches,
      },

      recentUsers,
    };
  };
}


module.exports = DashboardService;