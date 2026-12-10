const mongoose = require("mongoose");

const User = require("../models/user");
const PlayerPerformance = require("../models/performance");
const Match = require("../models/match");
const Team = require("../models/team");
const Tournament = require("../models/tournament");
const TournamentRegistration = require("../models/tournamentRegistration");

const ApiError = require("../utils/apiError");

class PlayerAnalyticsService {
  static findPlayer = async (identifier) => {
    let player;

    if (mongoose.Types.ObjectId.isValid(identifier)) {
      player = await User.findOne({
        _id: identifier,
        role: "PLAYER",
        isDeleted: { $ne: true },
      }).select("-passwordHash");
    } else {
      player = await User.findOne({
        slug: identifier,
        role: "PLAYER",
        isDeleted: { $ne: true },
      }).select("-passwordHash");
    }

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    return player;
  };

  static getPlayerAnalytics = async (
    identifier,
    { userId, role, sport } = {},
  ) => {
    const player = await this.findPlayer(identifier);

    if (role === "PLAYER" && player._id.toString() !== userId.toString()) {
      throw new ApiError(
        403,
        "You are not authorized to access this player's analytics",
      );
    }

    const filter = {
      playerId: player._id,
    };

    if (sport) {
      filter.sport = sport.toUpperCase();
    }

    const [
      careerStats,
      sportStatistics,
      sportSpecificStats,
      recentPerformances,
      ratingTrend,
      matchHistory,
      bestPerformances,
      tournamentStats,
      teamHistory,
      winLossStats,
    ] = await Promise.all([
      this.getCareerStats(filter),

      this.getSportStatistics(filter),

      this.getSportSpecificStats(filter),

      this.getRecentPerformances(filter),

      this.getRatingTrend(filter),

      this.getMatchHistory(filter),

      this.getBestPerformances(filter),

      this.getTournamentStats(player._id, sport),

      this.getTeamHistory(filter),

      this.getWinLossStats(filter),
    ]);

    const performanceSummary = this.getPerformanceSummary(
      careerStats,
      ratingTrend,
    );

    const achievementStats = this.getAchievementStats(
      careerStats,
      sportSpecificStats,
      tournamentStats,
      winLossStats,
    );

    const achievements = this.generateAchievements(achievementStats);

    return {
      player,

      careerStats,

      sportStatistics,

      sportSpecificStats,

      performanceSummary,

      winLossStats,

      tournamentStats,

      teamHistory,

      ratingTrend,

      recentPerformances,

      matchHistory,

      bestPerformances,

      achievementStats,

      achievements,
    };
  };

  static getCareerStats = async (filter) => {
    const [result] = await PlayerPerformance.aggregate([
      {
        $match: filter,
      },

      {
        $group: {
          _id: null,

          totalMatches: {
            $sum: 1,
          },

          ratedMatches: {
            $sum: {
              $cond: [{ $isNumber: "$rating" }, 1, 0],
            },
          },

          averageRating: {
            $avg: "$rating",
          },

          highestRating: {
            $max: "$rating",
          },

          lowestRating: {
            $min: "$rating",
          },
        },
      },
    ]);

    return {
      totalMatches: result?.totalMatches || 0,
      ratedMatches: result?.ratedMatches || 0,

      averageRating: Number((result?.averageRating || 0).toFixed(2)),

      highestRating: result?.highestRating || 0,
      lowestRating: result?.lowestRating || 0,
    };
  };

  static getSportStatistics = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: filter,
      },

      {
        $group: {
          _id: "$sport",

          matchesPlayed: {
            $sum: 1,
          },

          averageRating: {
            $avg: "$rating",
          },

          highestRating: {
            $max: "$rating",
          },

          totalRating: {
            $sum: {
              $ifNull: ["$rating", 0],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
          sport: "$_id",
          matchesPlayed: 1,
          totalRating: 1,
          highestRating: 1,

          averageRating: {
            $round: [
              {
                $ifNull: ["$averageRating", 0],
              },
              2,
            ],
          },
        },
      },

      {
        $sort: {
          matchesPlayed: -1,
        },
      },
    ]);
  };

  static getSportSpecificStats = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: filter,
      },

      {
        $group: {
          _id: "$sport",

          matchesPlayed: {
            $sum: 1,
          },

          goals: {
            $sum: {
              $ifNull: ["$stats.goals", 0],
            },
          },

          assists: {
            $sum: {
              $ifNull: ["$stats.assists", 0],
            },
          },

          shots: {
            $sum: {
              $ifNull: ["$stats.shots", 0],
            },
          },

          shotsOnTarget: {
            $sum: {
              $ifNull: ["$stats.shotsOnTarget", 0],
            },
          },

          tackles: {
            $sum: {
              $ifNull: ["$stats.tackles", 0],
            },
          },

          interceptions: {
            $sum: {
              $ifNull: ["$stats.interceptions", 0],
            },
          },

          runs: {
            $sum: {
              $ifNull: ["$stats.runs", 0],
            },
          },

          wickets: {
            $sum: {
              $ifNull: ["$stats.wickets", 0],
            },
          },

          ballsFaced: {
            $sum: {
              $ifNull: ["$stats.ballsFaced", 0],
            },
          },

          fours: {
            $sum: {
              $ifNull: ["$stats.fours", 0],
            },
          },

          sixes: {
            $sum: {
              $ifNull: ["$stats.sixes", 0],
            },
          },

          runsConceded: {
            $sum: {
              $ifNull: ["$stats.runsConceded", 0],
            },
          },

          points: {
            $sum: {
              $ifNull: ["$stats.points", 0],
            },
          },

          rebounds: {
            $sum: {
              $ifNull: ["$stats.rebounds", 0],
            },
          },

          steals: {
            $sum: {
              $ifNull: ["$stats.steals", 0],
            },
          },

          blocks: {
            $sum: {
              $ifNull: ["$stats.blocks", 0],
            },
          },

          turnovers: {
            $sum: {
              $ifNull: ["$stats.turnovers", 0],
            },
          },

          pointsWon: {
            $sum: {
              $ifNull: ["$stats.pointsWon", 0],
            },
          },

          smashes: {
            $sum: {
              $ifNull: ["$stats.smashes", 0],
            },
          },

          aces: {
            $sum: {
              $ifNull: ["$stats.aces", 0],
            },
          },

          netPoints: {
            $sum: {
              $ifNull: ["$stats.netPoints", 0],
            },
          },

          unforcedErrors: {
            $sum: {
              $ifNull: ["$stats.unforcedErrors", 0],
            },
          },

          // Tennis
          doubleFaults: {
            $sum: {
              $ifNull: ["$stats.doubleFaults", 0],
            },
          },

          winners: {
            $sum: {
              $ifNull: ["$stats.winners", 0],
            },
          },

          breakPointsWon: {
            $sum: {
              $ifNull: ["$stats.breakPointsWon", 0],
            },
          },

          // Swimming / Relay
          distanceMeters: {
            $sum: {
              $ifNull: ["$stats.distanceMeters", 0],
            },
          },

          durationSeconds: {
            $sum: {
              $ifNull: ["$stats.durationSeconds", 0],
            },
          },

          laps: {
            $sum: {
              $ifNull: ["$stats.laps", 0],
            },
          },

          minutesPlayed: {
            $sum: {
              $ifNull: ["$stats.minutesPlayed", 0],
            },
          },
        },
      },

      {
        $project: {
          _id: 0,
          sport: "$_id",
          matchesPlayed: 1,

          goals: 1,
          assists: 1,
          shots: 1,
          shotsOnTarget: 1,
          tackles: 1,
          interceptions: 1,

          runs: 1,
          wickets: 1,
          ballsFaced: 1,
          fours: 1,
          sixes: 1,
          runsConceded: 1,

          points: 1,
          rebounds: 1,
          steals: 1,
          blocks: 1,
          turnovers: 1,

          pointsWon: 1,
          smashes: 1,
          aces: 1,
          netPoints: 1,
          unforcedErrors: 1,

          doubleFaults: 1,
          winners: 1,
          breakPointsWon: 1,

          distanceMeters: 1,
          durationSeconds: 1,
          laps: 1,

          minutesPlayed: 1,
        },
      },

      {
        $sort: {
          matchesPlayed: -1,
        },
      },
    ]);
  };

  static getRecentPerformances = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: filter,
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
          as: "match",
        },
      },

      {
        $unwind: {
          path: "$match",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "tournaments",
          localField: "tournamentId",
          foreignField: "_id",
          as: "tournament",
        },
      },

      {
        $unwind: {
          path: "$tournament",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          as: "team",
        },
      },

      {
        $unwind: {
          path: "$team",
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

          match: {
            _id: "$match._id",
            name: "$match.name",
            slug: "$match.slug",
            status: "$match.status",
            scheduledAt: "$match.scheduledAt",
          },

          tournament: {
            _id: "$tournament._id",
            name: "$tournament.name",
            slug: "$tournament.slug",
          },

          team: {
            _id: "$team._id",
            name: "$team.name",
            slug: "$team.slug",
          },
        },
      },
    ]);
  };

  static getRatingTrend = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: {
          ...filter,
          rating: {
            $type: "number",
          },
        },
      },

      {
        $sort: {
          createdAt: -1,
        },
      },

      {
        $limit: 20,
      },

      {
        $sort: {
          createdAt: 1,
        },
      },

      {
        $lookup: {
          from: "matches",
          localField: "matchId",
          foreignField: "_id",
          as: "match",
        },
      },

      {
        $unwind: {
          path: "$match",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $project: {
          rating: 1,
          sport: 1,
          createdAt: 1,

          match: {
            _id: "$match._id",
            name: "$match.name",
            scheduledAt: "$match.scheduledAt",
          },
        },
      },
    ]);
  };

  static getMatchHistory = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: filter,
      },

      {
        $sort: {
          createdAt: -1,
        },
      },

      {
        $limit: 20,
      },

      {
        $lookup: {
          from: "matches",
          localField: "matchId",
          foreignField: "_id",
          as: "match",
        },
      },

      {
        $unwind: {
          path: "$match",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "tournaments",
          localField: "tournamentId",
          foreignField: "_id",
          as: "tournament",
        },
      },

      {
        $unwind: {
          path: "$tournament",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          as: "team",
        },
      },

      {
        $unwind: {
          path: "$team",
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

          match: {
            _id: "$match._id",
            name: "$match.name",
            slug: "$match.slug",
            status: "$match.status",
            scheduledAt: "$match.scheduledAt",
            winnerTeamId: "$match.winnerTeamId",
            teamAId: "$match.teamAId",
            teamBId: "$match.teamBId",
          },

          tournament: {
            _id: "$tournament._id",
            name: "$tournament.name",
          },

          team: {
            _id: "$team._id",
            name: "$team.name",
          },
        },
      },
    ]);
  };

  static getBestPerformances = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: {
          ...filter,
          rating: {
            $type: "number",
          },
        },
      },

      {
        $sort: {
          rating: -1,
          createdAt: -1,
        },
      },

      {
        $limit: 5,
      },

      {
        $lookup: {
          from: "matches",
          localField: "matchId",
          foreignField: "_id",
          as: "match",
        },
      },

      {
        $unwind: {
          path: "$match",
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

          match: {
            _id: "$match._id",
            name: "$match.name",
            scheduledAt: "$match.scheduledAt",
          },
        },
      },
    ]);
  };

  static getTournamentStats = async (playerId, sport) => {
    const filter = {
      playerId,
    };

    if (sport) {
      filter.sport = sport.toUpperCase();
    }

    const registrations = await TournamentRegistration.aggregate([
      {
        $match: filter,
      },

      {
        $group: {
          _id: "$status",
          count: {
            $sum: 1,
          },
        },
      },
    ]);

    const registrationStats = {
      totalRegistrations: 0,
      approved: 0,
      pending: 0,
      rejected: 0,
      waitlisted: 0,
    };

    registrations.forEach((registration) => {
      registrationStats.totalRegistrations += registration.count;

      const status = registration._id?.toUpperCase();

      if (status === "APPROVED") {
        registrationStats.approved += registration.count;
      }

      if (status === "PENDING") {
        registrationStats.pending += registration.count;
      }

      if (status === "REJECTED") {
        registrationStats.rejected += registration.count;
      }

      if (status === "WAITLISTED") {
        registrationStats.waitlisted += registration.count;
      }
    });

    const tournamentIds = await TournamentRegistration.distinct(
      "tournamentId",
      filter,
    );

    const tournamentFilter = {
      _id: {
        $in: tournamentIds,
      },
    };

    if (sport) {
      tournamentFilter.sport = sport.toUpperCase();
    }

    const tournaments = await Tournament.aggregate([
      {
        $match: tournamentFilter,
      },

      {
        $group: {
          _id: "$status",
          count: {
            $sum: 1,
          },
        },
      },
    ]);

    const tournamentStats = {
      totalTournaments: tournamentIds.length,
      completed: 0,
      active: 0,
      upcoming: 0,
      pendingApproval: 0,
    };

    tournaments.forEach((tournament) => {
      const status = tournament._id?.toUpperCase();

      if (status === "COMPLETED") {
        tournamentStats.completed += tournament.count;
      }

      if (status === "ACTIVE" || status === "ONGOING") {
        tournamentStats.active += tournament.count;
      }

      if (status === "UPCOMING" || status === "SCHEDULED") {
        tournamentStats.upcoming += tournament.count;
      }

      if (status === "PENDING" || status === "PENDING_APPROVAL") {
        tournamentStats.pendingApproval += tournament.count;
      }
    });

    return {
      ...registrationStats,
      ...tournamentStats,
    };
  };

  static getTeamHistory = async (filter) => {
    return PlayerPerformance.aggregate([
      {
        $match: filter,
      },

      {
        $group: {
          _id: "$teamId",
          matchesPlayed: {
            $sum: 1,
          },
          sports: {
            $addToSet: "$sport",
          },
          firstPerformance: {
            $min: "$createdAt",
          },
          lastPerformance: {
            $max: "$createdAt",
          },
        },
      },

      {
        $lookup: {
          from: "teams",
          localField: "_id",
          foreignField: "_id",
          as: "team",
        },
      },

      {
        $unwind: {
          path: "$team",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $project: {
          teamId: "$_id",
          teamName: "$team.name",
          teamSlug: "$team.slug",
          teamSport: "$team.sport",
          matchesPlayed: 1,
          sports: 1,
          firstPerformance: 1,
          lastPerformance: 1,
        },
      },

      {
        $sort: {
          matchesPlayed: -1,
        },
      },
    ]);
  };

  static getWinLossStats = async (filter) => {
    const performances = await PlayerPerformance.aggregate([
      {
        $match: filter,
      },

      {
        $group: {
          _id: "$matchId",
          teamId: {
            $first: "$teamId",
          },
        },
      },

      {
        $lookup: {
          from: "matches",
          localField: "_id",
          foreignField: "_id",
          as: "match",
        },
      },

      {
        $unwind: "$match",
      },

      {
        $project: {
          teamId: 1,
          matchStatus: "$match.status",
          winnerTeamId: "$match.winnerTeamId",
        },
      },
    ]);

    let wins = 0;
    let losses = 0;
    let draws = 0;

    performances.forEach((performance) => {
      if (performance.matchStatus !== "COMPLETED") {
        return;
      }

      const teamId = performance.teamId?.toString();
      const winnerId = performance.winnerTeamId?.toString();

      if (!winnerId) {
        draws++;
      } else if (winnerId === teamId) {
        wins++;
      } else {
        losses++;
      }
    });

    const totalCompleted = wins + losses + draws;

    return {
      totalCompletedMatches: totalCompleted,
      wins,
      losses,
      draws,

      winPercentage: totalCompleted
        ? Number(((wins / totalCompleted) * 100).toFixed(2))
        : 0,

      lossPercentage: totalCompleted
        ? Number(((losses / totalCompleted) * 100).toFixed(2))
        : 0,

      drawPercentage: totalCompleted
        ? Number(((draws / totalCompleted) * 100).toFixed(2))
        : 0,
    };
  };

  static getPerformanceSummary = (careerStats, ratingTrend) => {
    const ratings = ratingTrend
      .map((item) => item.rating)
      .filter((rating) => typeof rating === "number");

    const recentRatings = ratings.slice(-5);
    const previousRatings = ratings.slice(-10, -5);

    const recentAverage = recentRatings.length
      ? recentRatings.reduce((sum, rating) => sum + rating, 0) /
        recentRatings.length
      : 0;

    const previousAverage = previousRatings.length
      ? previousRatings.reduce((sum, rating) => sum + rating, 0) /
        previousRatings.length
      : 0;

    const improvement = recentAverage - previousAverage;

    let trend = "STABLE";

    if (recentRatings.length && previousRatings.length) {
      if (improvement > 0.25) {
        trend = "IMPROVING";
      } else if (improvement < -0.25) {
        trend = "DECLINING";
      }
    }

    return {
      totalMatches: careerStats.totalMatches,
      averageRating: careerStats.averageRating,
      bestRating: careerStats.highestRating,
      worstRating: careerStats.lowestRating,

      recentAverageRating: Number(recentAverage.toFixed(2)),

      previousAverageRating: Number(previousAverage.toFixed(2)),

      improvement: Number(improvement.toFixed(2)),
      trend,
    };
  };

  static getAchievementStats = (
    careerStats,
    sportSpecificStats,
    tournamentStats,
    winLossStats,
  ) => {
    return {
      matchesPlayed: careerStats.totalMatches,

      averageRating: careerStats.averageRating,

      highestRating: careerStats.highestRating,

      sportsPlayed: sportSpecificStats.length,

      tournamentsParticipated: tournamentStats.totalTournaments,

      tournamentsApproved: tournamentStats.approved,

      totalWins: winLossStats.wins,

      winPercentage: winLossStats.winPercentage,

      sportSpecificStats,
    };
  };

  static generateAchievements = (stats) => {
    const achievements = [];

    const addAchievement = (title, description, target, current, category) => {
      const progress = target
        ? Math.min(100, Math.round((current / target) * 100))
        : 100;

      achievements.push({
        title,
        description,
        category,
        target,
        current,
        progress,
        unlocked: current >= target,
      });
    };

    addAchievement(
      "Debut Player",
      "Complete your first recorded match",
      1,
      stats.matchesPlayed,
      "MATCHES",
    );

    addAchievement(
      "Rising Athlete",
      "Complete 10 matches",
      10,
      stats.matchesPlayed,
      "MATCHES",
    );

    addAchievement(
      "Experienced Athlete",
      "Complete 25 matches",
      25,
      stats.matchesPlayed,
      "MATCHES",
    );

    addAchievement(
      "Veteran Athlete",
      "Complete 50 matches",
      50,
      stats.matchesPlayed,
      "MATCHES",
    );

    addAchievement(
      "Century Club",
      "Complete 100 matches",
      100,
      stats.matchesPlayed,
      "MATCHES",
    );

    addAchievement(
      "Five Star Performer",
      "Achieve an average rating of 5",
      5,
      stats.averageRating,
      "RATING",
    );

    addAchievement(
      "Elite Performer",
      "Achieve an average rating of 8",
      8,
      stats.averageRating,
      "RATING",
    );

    addAchievement(
      "Tournament Debut",
      "Participate in your first tournament",
      1,
      stats.tournamentsParticipated,
      "TOURNAMENT",
    );

    addAchievement(
      "Tournament Regular",
      "Participate in 5 tournaments",
      5,
      stats.tournamentsParticipated,
      "TOURNAMENT",
    );

    addAchievement(
      "Tournament Veteran",
      "Participate in 10 tournaments",
      10,
      stats.tournamentsParticipated,
      "TOURNAMENT",
    );

    addAchievement(
      "First Victory",
      "Win your first completed match",
      1,
      stats.totalWins,
      "WIN",
    );

    addAchievement(
      "Winning Machine",
      "Win 10 matches",
      10,
      stats.totalWins,
      "WIN",
    );

    addAchievement(
      "Champion Mentality",
      "Win 25 matches",
      25,
      stats.totalWins,
      "WIN",
    );

    addAchievement(
      "Multi-Sport Athlete",
      "Participate in two different sports",
      2,
      stats.sportsPlayed,
      "SPORT",
    );

    return achievements;
  };
}

module.exports = PlayerAnalyticsService;
