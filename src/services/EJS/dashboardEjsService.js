const User = require("../../models/user");
const Team = require("../../models/team");
const Tournament = require("../../models/tournament");
const Match = require("../../models/match");
const DashboardService = require("../dashboardService");
const CoachAnalyticsService = require("../coachAnalyticsService");
const PlayerAnalyticsService = require("../playerAnalyticsService");

class DashboardEjsService {
  static getDashboard = async (user) => {
    switch (user.role) {
      case "ADMIN":
        return this.getAdminDashboard();

      case "MANAGER":
        return this.getManagerDashboard(user._id);

      case "COACH":
        return this.getCoachDashboard(user._id);

      case "PLAYER":
        return this.getPlayerDashboard(user._id);

      default:
        throw new Error("Invalid dashboard role");
    }
  };

  static getAdminDashboard = async () => {
    return DashboardService.getAdminDashboard();
  };

  static getManagerDashboard = async (managerId) => {
    const [
      coaches,
      players,
      pendingApprovals,
      totalTeams,
      totalTournaments,
      recentPlayers,
      tournaments,
    ] = await Promise.all([
      User.countDocuments({
        managerId,
        role: "COACH",
        isDeleted: false,
      }),

      User.countDocuments({
        managerId,
        role: "PLAYER",
        isDeleted: false,
      }),

      User.countDocuments({
        managerId,
        approvalStatus: "PENDING",
        isDeleted: false,
      }),

      Team.countDocuments({
        managerId,
        status: "ACTIVE",
      }),

      Tournament.countDocuments({
        createdBy: managerId,
      }),

      User.find({
        managerId,
        role: "PLAYER",
        isDeleted: false,
      })
        .select("name email sports profileImage approvalStatus")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Tournament.find({
        createdBy: managerId,
      }).select("_id"),
    ]);

    const tournamentIds = tournaments.map((tournament) => tournament._id);

    const [totalMatches, upcomingMatches, completedMatches] = await Promise.all(
      [
        Match.countDocuments({
          tournamentId: { $in: tournamentIds },
        }),

        Match.countDocuments({
          tournamentId: { $in: tournamentIds },
          status: "SCHEDULED",
          scheduledAt: { $gte: new Date() },
        }),

        Match.countDocuments({
          tournamentId: { $in: tournamentIds },
          status: "COMPLETED",
        }),
      ],
    );

    return {
      coaches,
      players,
      pendingApprovals,
      teams: totalTeams,
      tournaments: totalTournaments,
      matches: totalMatches,
      upcomingMatches,
      completedMatches,
      recentPlayers,
    };
  };

  static getCoachDashboard = async (coachId) => {
    const teams = await Team.find({
      coachId,
      status: "ACTIVE",
    }).select("_id players name sport");

    const teamIds = teams.map((team) => team._id);

    const playerIds = [
      ...new Set(
        teams.flatMap((team) =>
          (team.players || []).map((player) => player.toString()),
        ),
      ),
    ];

    const [
      upcomingMatches,
      completedMatches,
      liveMatches,
      recentPlayers,
      analytics,
    ] = await Promise.all([
      Match.countDocuments({
        $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
        status: "SCHEDULED",
        scheduledAt: { $gte: new Date() },
      }),

      Match.countDocuments({
        $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
        status: "COMPLETED",
      }),

      Match.countDocuments({
        $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
        status: "LIVE",
      }),

      User.find({
        _id: { $in: playerIds },
        isDeleted: false,
      })
        .select("name email sports profileImage")
        .limit(5)
        .lean(),

      CoachAnalyticsService.getCoachAnalytics(coachId),
    ]);

    return {
      teams: teams.length,
      players: playerIds.length,
      upcomingMatches,
      completedMatches,
      liveMatches,
      recentPlayers,
      analytics,
    };
  };

  static getPlayerDashboard = async (playerId) => {
    const teams = await Team.aggregate([
      {
        $match: {
          players: playerId,
          status: "ACTIVE",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "coachId",
          foreignField: "_id",
          as: "coach",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "managerId",
          foreignField: "_id",
          as: "manager",
        },
      },
      {
        $project: {
          name: 1,
          sport: 1,
          coach: { $arrayElemAt: ["$coach", 0] },
          manager: { $arrayElemAt: ["$manager", 0] },
        },
      },
      {
        $project: {
          name: 1,
          sport: 1,
          "coach.name": 1,
          "coach.profileImage": 1,
          "manager.name": 1,
        },
      },
    ]);

    const teamIds = teams.map((team) => team._id);

    const [upcomingMatches, completedMatches, liveMatches, analytics] =
      await Promise.all([
        Match.countDocuments({
          $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
          status: "SCHEDULED",
          scheduledAt: { $gte: new Date() },
        }),

        Match.countDocuments({
          $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
          status: "COMPLETED",
        }),

        Match.countDocuments({
          $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
          status: "LIVE",
        }),

        PlayerAnalyticsService.getPlayerAnalytics(playerId, {
          userId: playerId,
          role: "PLAYER",
        }),
      ]);

    return {
      teams,
      upcomingMatches,
      completedMatches,
      liveMatches,
      analytics,
    };
  };
}

module.exports = DashboardEjsService;
