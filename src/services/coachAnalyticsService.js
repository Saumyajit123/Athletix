const User = require("../models/user");
const Team = require("../models/team");
const Match = require("../models/match");
const PlayerPerformance = require("../models/performance");
const ApiError = require("../utils/apiError");

class CoachAnalyticsService {
  static findCoach = async (identifier) => {
    let coach;

    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      coach = await User.findOne({
        _id: identifier,
        role: "COACH",
        isDeleted: { $ne: true },
      });
    } else {
      coach = await User.findOne({
        slug: identifier.toLowerCase(),
        role: "COACH",
        isDeleted: { $ne: true },
      });
    }

    if (!coach) {
      throw new ApiError(404, "Coach not found");
    }

    return coach;
  };

  static getCoachAnalytics = async (identifier) => {
    const coach = await this.findCoach(identifier);
    const coachId = coach._id;

    const teams = await Team.find({ coachId })
      .select("_id name slug sport status players")
      .lean();

    const teamIds = teams.map((team) => team._id);

    const matchFilter = {
      $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
    };

    const completedMatchFilter = {
      ...matchFilter,
      status: "COMPLETED",
    };

    const [
      totalTeams,
      activeTeams,
      totalPlayers,
      totalMatches,
      completedMatches,
      wins,
      losses,
      draws,
      liveMatches,
      upcomingMatches,
      totalPerformanceRecords,
      averageRatingResult,
      topPlayers,
      recentPerformances,
    ] = await Promise.all([
      Team.countDocuments({ coachId }),

      Team.countDocuments({
        coachId,
        status: "ACTIVE",
      }),

      Team.aggregate([
        { $match: { coachId } },
        { $unwind: "$players" },
        { $group: { _id: "$players" } },
        { $count: "total" },
      ]),

      Match.countDocuments(matchFilter),

      Match.countDocuments(completedMatchFilter),

      Match.countDocuments({
        ...completedMatchFilter,
        winnerTeamId: { $in: teamIds },
      }),

      Match.countDocuments({
        ...completedMatchFilter,
        winnerTeamId: {
          $nin: teamIds,
          $ne: null,
        },
      }),

      Match.countDocuments({
        ...completedMatchFilter,
        winnerTeamId: null,
      }),

      Match.countDocuments({
        ...matchFilter,
        status: "LIVE",
      }),

      Match.countDocuments({
        ...matchFilter,
        status: "SCHEDULED",
        scheduledAt: { $gte: new Date() },
      }),

      PlayerPerformance.countDocuments({ coachId }),

      PlayerPerformance.aggregate([
        {
          $match: {
            coachId,
            rating: { $ne: null },
          },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
          },
        },
        {
          $project: {
            _id: 0,
            averageRating: {
              $round: ["$averageRating", 2],
            },
          },
        },
      ]),

      PlayerPerformance.aggregate([
        {
          $match: {
            coachId,
            rating: { $ne: null },
            playerId: { $ne: null },
          },
        },
        {
          $group: {
            _id: "$playerId",
            matchesPlayed: { $sum: 1 },
            averageRating: { $avg: "$rating" },
            totalRating: { $sum: "$rating" },
          },
        },
        {
          $sort: {
            averageRating: -1,
            matchesPlayed: -1,
          },
        },
        { $limit: 5 },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            pipeline: [
              {
                $project: {
                  name: 1,
                  slug: 1,
                  email: 1,
                  sports: 1,
                  profileImage: 1,
                },
              },
            ],
            as: "player",
          },
        },
        {
          $unwind: {
            path: "$player",
            preserveNullAndEmptyArrays: false,
          },
        },
        {
          $project: {
            _id: 0,
            playerId: "$_id",
            player: 1,
            matchesPlayed: 1,
            totalRating: 1,
            averageRating: {
              $round: ["$averageRating", 2],
            },
          },
        },
      ]),

      PlayerPerformance.find({ coachId })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const matchWinPercentage =
      completedMatches > 0
        ? Number(((wins / completedMatches) * 100).toFixed(2))
        : 0;

    const matchLossPercentage =
      completedMatches > 0
        ? Number(((losses / completedMatches) * 100).toFixed(2))
        : 0;

    const matchDrawPercentage =
      completedMatches > 0
        ? Number(((draws / completedMatches) * 100).toFixed(2))
        : 0;

    return {
      coach: {
        _id: coach._id,
        name: coach.name,
        slug: coach.slug,
        email: coach.email,
        sports: coach.sports,
        accountStatus: coach.accountStatus,
        approvalStatus: coach.approvalStatus,
      },

      teams: {
        total: totalTeams,
        active: activeTeams,
        details: teams,
      },

      players: {
        total: totalPlayers[0]?.total || 0,
      },

      matches: {
        total: totalMatches,
        completed: completedMatches,
        wins,
        losses,
        draws,
        live: liveMatches,
        upcoming: upcomingMatches,
      },

      matchPercentages: {
        win: matchWinPercentage,
        loss: matchLossPercentage,
        draw: matchDrawPercentage,
      },

      performance: {
        totalRecords: totalPerformanceRecords,
        averageRating: averageRatingResult[0]?.averageRating || 0,
      },

      topPlayers,
      recentPerformances,
    };
  };
}

module.exports = CoachAnalyticsService;
