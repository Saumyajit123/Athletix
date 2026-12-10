const mongoose = require("mongoose");

const PlayerPerformance = require("../models/performance");
const User = require("../models/user");
const Team = require("../models/team");
const ApiError = require("../utils/apiError");
const RankingService = require("./rankingService");

class RecommendationService {
  static getSortOptions = (sort) => {
    const options = {
      rating: {
        averageRating: -1,
        matchesPlayed: -1,
      },

      matches: {
        matchesPlayed: -1,
        averageRating: -1,
      },

      recent: {
        latestPerformance: -1,
      },
    };

    return options[sort] || options.rating;
  };

  static toObjectId = (id) => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    return new mongoose.Types.ObjectId(id);
  };

  static getPlayerStatisticsPipeline = () => {
    return [
      {
        $group: {
          _id: "$playerId",

          sport: {
            $first: "$sport",
          },

          matchesPlayed: {
            $sum: 1,
          },

          averageRating: {
            $avg: "$rating",
          },

          totalRating: {
            $sum: {
              $ifNull: ["$rating", 0],
            },
          },

          totalGoals: {
            $sum: {
              $ifNull: ["$stats.goals", 0],
            },
          },

          totalAssists: {
            $sum: {
              $ifNull: ["$stats.assists", 0],
            },
          },

          totalRuns: {
            $sum: {
              $ifNull: ["$stats.runs", 0],
            },
          },

          totalWickets: {
            $sum: {
              $ifNull: ["$stats.wickets", 0],
            },
          },

          totalPoints: {
            $sum: {
              $ifNull: ["$stats.points", 0],
            },
          },

          totalRebounds: {
            $sum: {
              $ifNull: ["$stats.rebounds", 0],
            },
          },

          totalAces: {
            $sum: {
              $ifNull: ["$stats.aces", 0],
            },
          },

          totalSmashes: {
            $sum: {
              $ifNull: ["$stats.smashes", 0],
            },
          },

          totalPointsWon: {
            $sum: {
              $ifNull: ["$stats.pointsWon", 0],
            },
          },

          totalDistanceMeters: {
            $sum: {
              $ifNull: ["$stats.distanceMeters", 0],
            },
          },

          totalDurationSeconds: {
            $sum: {
              $ifNull: ["$stats.durationSeconds", 0],
            },
          },

          latestPerformance: {
            $max: "$createdAt",
          },
        },
      },

      {
        $addFields: {
          averageRating: {
            $round: [
              {
                $ifNull: ["$averageRating", 0],
              },
              2,
            ],
          },

          totalRating: {
            $round: ["$totalRating", 2],
          },
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          pipeline: [
            {
              $match: {
                role: "PLAYER",
                accountStatus: "ACTIVE",
                approvalStatus: "APPROVED",
                isDeleted: {
                  $ne: true,
                },
              },
            },

            {
              $project: {
                name: 1,
                email: 1,
                sports: 1,
                profileImage: 1,
                phone: 1,
              },
            },
          ],
          as: "playerDetails",
        },
      },

      {
        $unwind: "$playerDetails",
      },
    ];
  };

  static getPlayers = async ({
    sport,
    minRating = 0,
    minMatches = 0,
    team,
    excludeTeam,
    page = 1,
    limit = 10,
    sort = "rating",
  }) => {
    const filter = {};

    if (sport) {
      filter.sport = sport;
    }

    if (Number(minRating) > 0) {
      filter.averageRating = {
        $gte: Number(minRating),
      };
    }

    if (Number(minMatches) > 0) {
      filter.matchesPlayed = {
        $gte: Number(minMatches),
      };
    }

    const teamId = this.toObjectId(team);

    if (teamId) {
      filter.teamId = teamId;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const pipeline = [
      ...this.getPlayerStatisticsPipeline(),

      {
        $match: filter,
      },

      {
        $sort: this.getSortOptions(sort),
      },

      {
        $skip: skip,
      },

      {
        $limit: Number(limit),
      },

      {
        $project: {
          _id: 0,
          playerId: "$_id",
          sport: 1,
          playerDetails: 1,
          matchesPlayed: 1,
          averageRating: 1,
          totalRating: 1,
          totalGoals: 1,
          totalAssists: 1,
          totalRuns: 1,
          totalWickets: 1,
          totalPoints: 1,
          totalRebounds: 1,
          totalAces: 1,
          totalSmashes: 1,
          totalPointsWon: 1,
          totalDistanceMeters: 1,
          totalDurationSeconds: 1,
          latestPerformance: 1,
        },
      },
    ];

    if (excludeTeam) {
      const excludeTeamId = this.toObjectId(excludeTeam);

      if (excludeTeamId) {
        const excludeTeamData = await Team.findById(excludeTeamId)
          .select("players")
          .lean();

        if (excludeTeamData) {
          const excludedPalyerIds = excludeTeamData.players || [];

          pipeline.splice(pipeline.length - 4, 0, {
            $match: {
              _id: {
                $nin: excludedPalyerIds,
              },
            },
          });
        }
      }
    }

    const countPipeline = [
      ...this.getPlayerStatisticsPipeline(),
      {
        $match: filter,
      },
      {
        $count: "total",
      },
    ];

    const [players, countResult] = await Promise.all([
      PlayerPerformance.aggregate(pipeline),
      PlayerPerformance.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total || 0;

    return {
      players,

      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  };

  static getTopTalent = async ({
    sport,
    minRating = 0,
    minMatches = 1,
    limit = 10,
  }) => {
    const pipeline = [
      ...this.getPlayerStatisticsPipeline(),
      {
        $match: {
          sport,

          averageRating: {
            $gte: Number(minRating),
          },

          matchesPlayed: {
            $gte: Number(minMatches),
          },
        },
      },

      {
        $sort: {
          averageRating: -1,
          matchesPlayed: -1,
          totalRating: -1,
        },
      },

      {
        $limit: Number(limit),
      },

      {
        $project: {
          _id: 0,
          playerId: "$_id",
          sport: 1,
          playerDetails: 1,
          matchesPlayed: 1,
          averageRating: 1,
          totalRating: 1,
          totalGoals: 1,
          totalAssists: 1,
          totalRuns: 1,
          totalWickets: 1,
          totalPoints: 1,
          totalRebounds: 1,
          totalAces: 1,
          totalSmashes: 1,
          totalPointsWon: 1,
          totalDistanceMeters: 1,
          totalDurationSeconds: 1,
        },
      },
    ];

    const players = await PlayerPerformance.aggregate(pipeline);

    return players.map((player, index) => ({
      rank: index + 1,
      ...player,
    }));
  };

  static playerTalentProfile = async (identifier) => {
    const playerIdentifier = String(identifier);

    let player;

    if (/^[0-9a-fA-F]{24}$/.test(playerIdentifier)) {
      player = await User.findOne({
        _id: playerIdentifier,
        role: "PLAYER",
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: {
          $ne: true,
        },
      }).select("name email sports profileImage");
    } else {
      player = await User.findOne({
        slug: playerIdentifier.toLowerCase(),
        role: "PLAYER",
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: {
          $ne: true,
        },
      }).select("name email sports profileImage");
    }

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    const statistics = await PlayerPerformance.aggregate([
      {
        $match: {
          playerId: player._id,
        },
      },

      ...this.getPlayerStatisticsPipeline(),

      {
        $project: {
          _id: 0,
          playerId: "$_id",
          sport: 1,
          matchesPlayed: 1,
          averageRating: 1,
          totalRating: 1,
          totalGoals: 1,
          totalAssists: 1,
          totalRuns: 1,
          totalWickets: 1,
          totalPoints: 1,
          totalRebounds: 1,
          totalAces: 1,
          totalSmashes: 1,
          totalPointsWon: 1,
          totalDistanceMeters: 1,
          totalDurationSeconds: 1,
        },
      },
    ]);

    const recentPerformances = await PlayerPerformance.aggregate([
      {
        $match: {
          playerId: player._id,
        },
      },

      {
        $sort: {
          createdAt: -1,
        },
      },

      {
        $limit: 10,
      },

      {
        $lookup: {
          from: "matches",
          localField: "matchId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                slug: 1,
                scheduledAt: 1,
                status: 1,
                venue: 1,
              },
            },
          ],
          as: "matchDetails",
        },
      },

      {
        $unwind: {
          path: "$matchDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $project: {
          sport: 1,
          stats: 1,
          rating: 1,
          remarks: 1,
          createdAt: 1,
          matchDetails: 1,
        },
      },
    ]);

    return {
      player,
      statistics,
      recentPerformances,
    };
  };

  static suggestedPlayersForTeam = async ({
    teamId,
    limit = 10,
    minRating = 0,
    minMatches = 1,
  }) => {
    const teamObjectId = this.toObjectId(teamId);

    if (!teamObjectId) {
      throw new ApiError(400, "Invalid team ID");
    }

    const team = await Team.findById(teamObjectId).lean();

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const existingPlayers = team.players || [];

    const pipeline = [
      ...this.getPlayerStatisticsPipeline(),

      {
        $match: {
          sport: team.sport,

          averageRating: {
            $gte: Number(minRating),
          },

          matchesPlayed: {
            $gte: Number(minMatches),
          },

          _id: {
            $nin: existingPlayers,
          },
        },
      },

      {
        $sort: {
          averageRating: -1,
          matchesPlayed: -1,
        },
      },

      {
        $limit: Number(limit),
      },

      {
        $project: {
          _id: 0,
          playerId: "$_id",
          sport: 1,
          playerDetails: 1,
          matchesPlayed: 1,
          averageRating: 1,
          totalRating: 1,
          totalGoals: 1,
          totalAssists: 1,
          totalRuns: 1,
          totalWickets: 1,
          totalPoints: 1,
          totalRebounds: 1,
          totalAces: 1,
          totalSmashes: 1,
          totalPointsWon: 1,
        },
      },
    ];

    const players = await PlayerPerformance.aggregate(pipeline);

    return {
      team: {
        _id: team._id,
        name: team.name,
        sport: team.sport,
      },
      suggestedPlayers: players,
    };
  };
}

module.exports = RecommendationService;
