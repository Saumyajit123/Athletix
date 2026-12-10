const Match = require("../models/match");
const Team = require("../models/team");
const PlayerPerformance = require("../models/performance");
const ApiError = require("../utils/apiError");

class MatchAnalyticsService {
  static getMatchAnalytics = async (matchId) => {
    const match = await Match.findById(matchId);

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const performances = await PlayerPerformance.find({
      matchId,
      isDeleted: false,
    }).lean();

    const teamA = await Team.findById(match.teamAId).lean();
    const teamB = await Team.findById(match.teamBId).lean();

    if (!teamA || !teamB) {
      throw new ApiError(404, "Teams not found");
    }

    const teamAPlayers = performances.filter(
      (p) => p.teamId?.toString() === teamA._id.toString(),
    );

    const teamBPlayers = performances.filter(
      (p) => p.teamId?.toString() === teamB._id.toString(),
    );

    const averageRating = (players) => {
      if (!players.length) return 0;

      const total = players.reduce(
        (sum, player) => sum + (player.rating || 0),
        0,
      );

      return Number((total / players.length).toFixed(2));
    };

    return {
      match,
      teams: {
        teamA: {
          team: teamA,
          playersCount: teamAPlayers.length,
          averageRating: averageRating(teamAPlayers),
        },
        teamB: {
          team: teamB,
          playersCount: teamBPlayers.length,
          averageRating: averageRating(teamBPlayers),
        },
      },
      totalPerformances: performances.length,
      performances,
    };
  };

  static getMatchSummary = async (matchId) => {
    const match = await Match.findById(matchId).lean();

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    const teamA = await Team.findById(match.teamAId)
      .select("name slug sport")
      .lean();

    const teamB = await Team.findById(match.teamBId)
      .select("name slug sport")
      .lean();

    return {
      matchId: match._id,
      tournamentId: match.tournamentId,
      scheduledAt: match.scheduledAt,
      status: match.status,
      teamA,
      teamB,
      winnerTeamId: match.winnerTeamId || null,
      result:
        match.status === "COMPLETED"
          ? match.winnerTeamId
            ? "WINNER DECLARED"
            : "DRAW"
          : "RESULT NOT AVAILABLE",
    };
  };

  static getMatchPlayers = async (matchId) => {
    const matchExists = await Match.exists({ _id: matchId });

    if (!matchExists) {
      throw new ApiError(404, "Match not found");
    }

    return PlayerPerformance.aggregate([
      {
        $match: {
          matchId: matchExists._id,
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "playerId",
          foreignField: "_id",
          as: "player",
        },
      },
      {
        $unwind: {
          path: "$player",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          playerId: 1,
          teamId: 1,
          sport: 1,
          rating: 1,
          stats: 1,
          remarks: 1,
          "player.name": 1,
          "player.email": 1,
          "player.profileImage": 1,
        },
      },
    ]);
  };

  static getTeamMatchHistory = async (teamId, page = 1, limit = 10) => {
    const team = await Team.findById(teamId).lean();

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const filter = {
      $or: [{ teamAId: teamId }, { teamBId: teamId }],
    };

    const skip = (page - 1) * limit;

    const [matches, total] = await Promise.all([
      Match.find(filter)
        .sort({ scheduledAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Match.countDocuments(filter),
    ]);

    return {
      team,
      matches,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getTeamStatistics = async (teamId) => {
    const team = await Team.findById(teamId).lean();

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const matches = await Match.find({
      $or: [{ teamAId: teamId }, { teamBId: teamId }],
      status: "COMPLETED",
    }).lean();

    let wins = 0;
    let losses = 0;
    let draws = 0;

    for (const match of matches) {
      if (!match.winnerTeamId) {
        draws++;
      } else if (match.winnerTeamId.toString() === teamId.toString()) {
        wins++;
      } else {
        losses++;
      }
    }

    const totalMatches = matches.length;

    return {
      team,
      statistics: {
        totalMatches,
        wins,
        losses,
        draws,
        winPercentage: totalMatches
          ? Number(((wins / totalMatches) * 100).toFixed(2))
          : 0,
        lossPercentage: totalMatches
          ? Number(((losses / totalMatches) * 100).toFixed(2))
          : 0,
        drawPercentage: totalMatches
          ? Number(((draws / totalMatches) * 100).toFixed(2))
          : 0,
      },
    };
  };

  static getHeadToHead = async (teamAId, teamBId) => {
    if (teamAId === teamBId) {
      throw new ApiError(400, "Both teams must be different");
    }

    const [teamA, teamB] = await Promise.all([
      Team.findById(teamAId).lean(),
      Team.findById(teamBId).lean(),
    ]);

    if (!teamA || !teamB) {
      throw new ApiError(404, "One or both teams not found");
    }

    const matches = await Match.find({
      status: "COMPLETED",
      $or: [
        { teamAId, teamBId },
        { teamAId: teamBId, teamBId: teamAId },
      ],
    })
      .sort({ scheduledAt: -1 })
      .lean();

    let teamAWins = 0;
    let teamBWins = 0;
    let draws = 0;

    for (const match of matches) {
      if (!match.winnerTeamId) {
        draws++;
      } else if (match.winnerTeamId.toString() === teamAId.toString()) {
        teamAWins++;
      } else if (match.winnerTeamId.toString() === teamBId.toString()) {
        teamBWins++;
      }
    }

    return {
      teamA,
      teamB,
      totalMatches: matches.length,
      teamAWins,
      teamBWins,
      draws,
      matches,
    };
  };
}

module.exports = MatchAnalyticsService;
