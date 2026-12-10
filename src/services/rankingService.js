const mongoose = require("mongoose");

const PlayerPerformance = require("../models/performance");
const User = require("../models/user");
const Team = require("../models/team");
const Tournament = require("../models/tournament");
const ApiError = require("../utils/apiError");

class RankingService {
  static getSortOptions = (sort) => {
    const sortOptions = {
      score: { totalRating: -1, matchesPlayed: -1 },
      rating: { averageRating: -1, matchesPlayed: -1 },
      matches: { matchesPlayed: -1, averageRating: -1 },
    };

    return sortOptions[sort] || sortOptions.score;
  };

  static toObjectId = (id) => {
    if (!id) return null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      return new mongoose.Types.ObjectId(id);
    }

    return null;
  };

  static buildFilter = ({ sport, tournament, team }) => {
    const filter = {};

    if (sport) {
      filter.sport = sport;
    }

    if (tournament) {
      const tournamentId = this.toObjectId(tournament);

      if (tournamentId) {
        filter.tournamentId = tournamentId;
      }
    }

    if (team) {
      const teamId = this.toObjectId(team);

      if (teamId) {
        filter.teamId = teamId;
      }
    }

    return filter;
  };

  static getStatisticsPipeline = (filter = {}) => {
    return [
      {
        $match: filter,
      },

      {
        $group: {
          _id: "$playerId",

          sport: {
            $first: "$sport",
          },

          matchesPlayed: {
            $sum: 1,
          },

          totalRating: {
            $sum: {
              $ifNull: ["$rating", 0],
            },
          },

          averageRating: {
            $avg: "$rating",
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

          totalPointsWon: {
            $sum: {
              $ifNull: ["$stats.pointsWon", 0],
            },
          },

          totalSmashes: {
            $sum: {
              $ifNull: ["$stats.smashes", 0],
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
              $project: {
                name: 1,
                email: 1,
                sports: 1,
                profileImage: 1,
              },
            },
          ],
          as: "playerDetails",
        },
      },

      {
        $unwind: {
          path: "$playerDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $project: {
          playerId: "$_id",
          _id: 0,
          sport: 1,
          playerDetails: 1,
          matchesPlayed: 1,
          totalRating: 1,
          averageRating: 1,
          totalGoals: 1,
          totalAssists: 1,
          totalRuns: 1,
          totalWickets: 1,
          totalPoints: 1,
          totalRebounds: 1,
          totalAces: 1,
          totalPointsWon: 1,
          totalSmashes: 1,
          totalDistanceMeters: 1,
          totalDurationSeconds: 1,
        },
      },
    ];
  };

  static getRankings = async ({
    page = 1,
    limit = 10,
    sport,
    tournament,
    team,
    sort = "score",
  }) => {
    const filter = this.buildFilter({
      sport,
      tournament,
      team,
    });

    const skip = (Number(page) - 1) * Number(limit);

    const pipeline = [
      ...this.getStatisticsPipeline(filter),

      {
        $sort: this.getSortOptions(sort),
      },
      {
        $skip: skip,
      },
      {
        $limit: Number(limit),
      },
    ];

    const countPipeline = [
      ...this.getStatisticsPipeline(filter),
      {
        $count: "total",
      },
    ];

    const [rankings, countResult] = await Promise.all([
      PlayerPerformance.aggregate(pipeline),
      PlayerPerformance.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total || 0;

    return {
      rankings: rankings.map((player, index) => ({
        rank: skip + index + 1,
        ...player,
      })),

      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  };

  static getTopPlayers = async ({
    limit = 10,
    sport,
    tournament,
    sort = "score",
  }) => {
    const filter = this.buildFilter({
      sport,
      tournament,
    });

    const pipeline = [
      ...this.getStatisticsPipeline(filter),

      {
        $sort: this.getSortOptions(sort),
      },

      {
        $limit: Number(limit),
      },
    ];

    const players = await PlayerPerformance.aggregate(pipeline);

    return players.map((player, index) => ({
      rank: index + 1,
      ...player,
    }));
  };

  static getPlayerStatistics = async (identifier) => {
    let player;

    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      player = await User.findOne({
        _id: identifier,
        role: "PLAYER",
        isDeleted: { $ne: true },
      }).select("name email sports profileImage");
    } else {
      player = await User.findOne({
        slug: identifier.toLowerCase(),
        role: "PLAYER",
        isDeleted: { $ne: true },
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

      ...this.getStatisticsPipeline(),

      {
        $limit: 1,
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
      statistics: statistics[0] || null,
      recentPerformances,
    };
  };

  static getTournamentRankings = async (
    identifier,
    page = 1,
    limit = 10,
    sort = "score",
  ) => {
    let tournament;

    const tournamentId = String(identifier);

    if (/^[0-9a-fA-F]{24}$/.test(tournamentId)) {
      tournament = await Tournament.findById(tournamentId);
    } else {
      tournament = await Tournament.findOne({
        slug: tournamentId.toLowerCase(),
      });
    }

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    return this.getRankings({
      page,
      limit,
      sport: tournament.sport,
      tournament: tournament._id,
      sort,
    });
  };

  static getSportRankings = async ({
    sport,
    page = 1,
    limit = 10,
    tournament,
    sort = "score",
  }) => {
    return this.getRankings({
      page,
      limit,
      sport,
      tournament,
      sort,
    });
  };
}

module.exports = RankingService;
