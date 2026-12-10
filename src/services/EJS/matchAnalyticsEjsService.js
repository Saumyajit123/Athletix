const mongoose = require("mongoose");
const Match = require("../../models/match");
const Team = require("../../models/team");
const Performance = require("../../models/performance");
const ApiError = require("../../utils/apiError");

class MatchAnalyticsEjsService {
  static getRole = (user) =>
    String(user?.role || user?.roleName || "").toUpperCase();

  static getUserId = (user) => user?._id || user?.id;

  static objectId = (value, label = "ID") => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new ApiError(400, `Invalid ${label}`);
    }
    return new mongoose.Types.ObjectId(value);
  };

  static getIdentifierMatch = (identifier) => {
    if (
      mongoose.Types.ObjectId.isValid(identifier) &&
      String(new mongoose.Types.ObjectId(identifier)) === String(identifier)
    ) {
      return { _id: new mongoose.Types.ObjectId(identifier) };
    }

    return { slug: String(identifier).toLowerCase() };
  };

  static getAccessibleTeamFilter = (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    if (role === "ADMIN") return {};
    if (role === "MANAGER") return { managerId: userId };
    if (role === "COACH") return { coachId: userId };
    if (role === "PLAYER") return { players: userId };

    throw new ApiError(403, "You are not allowed to access match analytics");
  };

  static getAccessibleTeamIds = async (user) => {
    const teams = await Team.aggregate([
      { $match: this.getAccessibleTeamFilter(user) },
      { $project: { _id: 1 } },
    ]);

    return teams.map((team) => team._id);
  };

  static getMatchScope = async (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    if (role === "ADMIN") return {};
    if (role === "MANAGER") return { createdBy: userId };

    const teamIds = await this.getAccessibleTeamIds(user);

    if (!teamIds.length) {
      return { _id: { $exists: false } };
    }

    return {
      $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
    };
  };

  static getTeams = async (user) => {
    return Team.aggregate([
      { $match: this.getAccessibleTeamFilter(user) },
      { $sort: { name: 1 } },
      {
        $project: {
          name: 1,
          slug: 1,
          sport: 1,
          status: 1,
        },
      },
    ]);
  };

  static getDashboard = async (user, query = {}) => {
    const matchFilter = await this.getMatchScope(user);

    if (query.status) {
      matchFilter.status = query.status;
    }

    if (query.teamId && mongoose.Types.ObjectId.isValid(query.teamId)) {
      const teamId = new mongoose.Types.ObjectId(query.teamId);

      matchFilter.$and = [
        ...(matchFilter.$and || []),
        {
          $or: [{ teamAId: teamId }, { teamBId: teamId }],
        },
      ];
    }

    const [teams, matches] = await Promise.all([
      this.getTeams(user),

      Match.aggregate([
        { $match: matchFilter },
        {
          $lookup: {
            from: "teams",
            localField: "teamAId",
            foreignField: "_id",
            as: "teamA",
          },
        },
        {
          $lookup: {
            from: "teams",
            localField: "teamBId",
            foreignField: "_id",
            as: "teamB",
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
            path: "$teamA",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: "$teamB",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: "$tournament",
            preserveNullAndEmptyArrays: true,
          },
        },
        { $sort: { scheduledAt: -1, createdAt: -1 } },
        { $limit: 100 },
      ]),
    ]);

    return {
      teams,
      matches,
      filters: {
        status: query.status || "",
        teamId: query.teamId || "",
      },
    };
  };

  static getMatchAnalytics = async (user, identifier) => {
    const scope = await this.getMatchScope(user);

    const matchRows = await Match.aggregate([
      {
        $match: {
          ...this.getIdentifierMatch(identifier),
          ...scope,
        },
      },
      {
        $lookup: {
          from: "teams",
          localField: "teamAId",
          foreignField: "_id",
          as: "teamA",
        },
      },
      {
        $lookup: {
          from: "teams",
          localField: "teamBId",
          foreignField: "_id",
          as: "teamB",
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
          path: "$teamA",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: "$teamB",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: "$tournament",
          preserveNullAndEmptyArrays: true,
        },
      },
      { $limit: 1 },
    ]);

    if (!matchRows.length) {
      throw new ApiError(404, "Match not found");
    }

    const match = matchRows[0];

    const performances = await Performance.aggregate([
      {
        $match: {
          matchId: match._id,
          isDeleted: { $ne: true },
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
      { $sort: { rating: -1, createdAt: 1 } },
      {
        $project: {
          matchId: 1,
          playerId: 1,
          teamId: 1,
          sport: 1,
          stats: 1,
          rating: 1,
          remarks: 1,
          playerName: "$player.name",
          playerEmail: "$player.email",
          profileImage: "$player.profileImage",
          teamName: "$team.name",
        },
      },
    ]);

    const summarize = (team) => {
      const rows = performances.filter(
        (item) => String(item.teamId) === String(team?._id),
      );

      const rated = rows.filter((item) => Number.isFinite(item.rating));

      const averageRating = rated.length
        ? Number(
            (
              rated.reduce((sum, item) => sum + item.rating, 0) / rated.length
            ).toFixed(2),
          )
        : 0;

      return {
        team,
        playersCount: rows.length,
        averageRating,
      };
    };

    return {
      match,
      teams: {
        teamA: summarize(match.teamA),
        teamB: summarize(match.teamB),
      },
      totalPerformances: performances.length,
      performances,
    };
  };

  static getTeamAnalytics = async (user, teamId) => {
    const id = this.objectId(teamId, "team ID");

    const teamRows = await Team.aggregate([
      {
        $match: {
          _id: id,
          ...this.getAccessibleTeamFilter(user),
        },
      },
      {
        $lookup: {
          from: "matches",
          let: { teamId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$status", "COMPLETED"] },
                    {
                      $or: [
                        { $eq: ["$teamAId", "$$teamId"] },
                        { $eq: ["$teamBId", "$$teamId"] },
                      ],
                    },
                  ],
                },
              },
            },
            { $sort: { scheduledAt: -1 } },
          ],
          as: "completedMatches",
        },
      },
      {
        $addFields: {
          totalMatches: { $size: "$completedMatches" },
          wins: {
            $size: {
              $filter: {
                input: "$completedMatches",
                as: "match",
                cond: {
                  $eq: ["$$match.winnerTeamId", "$_id"],
                },
              },
            },
          },
          draws: {
            $size: {
              $filter: {
                input: "$completedMatches",
                as: "match",
                cond: {
                  $eq: ["$$match.winnerTeamId", null],
                },
              },
            },
          },
        },
      },
      {
        $addFields: {
          losses: {
            $subtract: [{ $subtract: ["$totalMatches", "$wins"] }, "$draws"],
          },
          winPercentage: {
            $cond: [
              { $gt: ["$totalMatches", 0] },
              {
                $round: [
                  {
                    $multiply: [
                      {
                        $divide: ["$wins", "$totalMatches"],
                      },
                      100,
                    ],
                  },
                  2,
                ],
              },
              0,
            ],
          },
          drawPercentage: {
            $cond: [
              { $gt: ["$totalMatches", 0] },
              {
                $round: [
                  {
                    $multiply: [
                      {
                        $divide: ["$draws", "$totalMatches"],
                      },
                      100,
                    ],
                  },
                  2,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $lookup: {
          from: "matches",
          let: { teamId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $or: [
                    { $eq: ["$teamAId", "$$teamId"] },
                    { $eq: ["$teamBId", "$$teamId"] },
                  ],
                },
              },
            },
            {
              $lookup: {
                from: "teams",
                localField: "teamAId",
                foreignField: "_id",
                as: "teamA",
              },
            },
            {
              $lookup: {
                from: "teams",
                localField: "teamBId",
                foreignField: "_id",
                as: "teamB",
              },
            },
            {
              $unwind: {
                path: "$teamA",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $unwind: {
                path: "$teamB",
                preserveNullAndEmptyArrays: true,
              },
            },
            { $sort: { scheduledAt: -1 } },
            { $limit: 50 },
          ],
          as: "matchHistory",
        },
      },
      {
        $project: {
          players: 0,
          completedMatches: 0,
        },
      },
      { $limit: 1 },
    ]);

    if (!teamRows.length) {
      throw new ApiError(404, "Team not found");
    }

    const row = teamRows[0];

    const statistics = {
      totalMatches: row.totalMatches,
      wins: row.wins,
      losses: row.losses,
      draws: row.draws,
      winPercentage: row.winPercentage,
      drawPercentage: row.drawPercentage,
      lossPercentage: Number(
        (100 - row.winPercentage - row.drawPercentage).toFixed(2),
      ),
    };

    return {
      team: row,
      statistics,
      matches: row.matchHistory || [],
    };
  };

  static getHeadToHead = async (user, teamAId, teamBId) => {
    const teamAObjectId = this.objectId(teamAId, "first team ID");
    const teamBObjectId = this.objectId(teamBId, "second team ID");

    if (String(teamAObjectId) === String(teamBObjectId)) {
      throw new ApiError(400, "Please select two different teams");
    }

    const teamFilter = this.getAccessibleTeamFilter(user);

    const [teamA, teamB] = await Promise.all([
      Team.aggregate([
        { $match: { _id: teamAObjectId, ...teamFilter } },
        { $limit: 1 },
      ]),
      Team.aggregate([
        { $match: { _id: teamBObjectId, ...teamFilter } },
        { $limit: 1 },
      ]),
    ]);

    if (!teamA.length || !teamB.length) {
      throw new ApiError(
        404,
        "One or both teams were not found or are not accessible",
      );
    }

    const matches = await Match.aggregate([
      {
        $match: {
          status: "COMPLETED",
          $or: [
            {
              teamAId: teamAObjectId,
              teamBId: teamBObjectId,
            },
            {
              teamAId: teamBObjectId,
              teamBId: teamAObjectId,
            },
          ],
        },
      },
      { $sort: { scheduledAt: -1 } },
      {
        $lookup: {
          from: "teams",
          localField: "teamAId",
          foreignField: "_id",
          as: "teamA",
        },
      },
      {
        $lookup: {
          from: "teams",
          localField: "teamBId",
          foreignField: "_id",
          as: "teamB",
        },
      },
      {
        $unwind: {
          path: "$teamA",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: "$teamB",
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    let teamAWins = 0;
    let teamBWins = 0;
    let draws = 0;

    matches.forEach((match) => {
      if (!match.winnerTeamId) {
        draws++;
      } else if (String(match.winnerTeamId) === String(teamAObjectId)) {
        teamAWins++;
      } else if (String(match.winnerTeamId) === String(teamBObjectId)) {
        teamBWins++;
      }
    });

    return {
      teamA: teamA[0],
      teamB: teamB[0],
      totalMatches: matches.length,
      teamAWins,
      teamBWins,
      draws,
      matches,
    };
  };
}

module.exports = MatchAnalyticsEjsService;
