const mongoose = require("mongoose");

const PlayerPerformance = require("../models/performance");
const Match = require("../models/match");
const Team = require("../models/team");
const User = require("../models/user");
const Tournament = require("../models/tournament");
const TournamentRegistration = require("../models/tournamentRegistration");
const ApiError = require("../utils/apiError");
const createUniqueSlug = require("../utils/createUniqueSlug");
const { sportStats } = require("../validations/performanceValidation");

class PerformanceService {
  static getPerformanceQuery = (identifier) => {
    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      return { _id: identifier };
    }

    return { slug: identifier.toLowerCase() };
  };

  static getMatchQuery = (identifier) => {
    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      return { _id: identifier };
    }

    return { slug: identifier.toLowerCase() };
  };

  static getTeamQuery = (identifier) => {
    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      return { _id: identifier };
    }

    return { slug: identifier.toLowerCase() };
  };

  static validateStats = (sport, stats) => {
    const schema = sportStats[sport];

    if (!schema) {
      throw new ApiError(400, "Unsupported sport");
    }

    const { error, value } = schema.validate(stats, {
      abortEarly: false,
      allowUnknown: false,
      convert: true,
    });

    if (error) {
      throw new ApiError(
        400,
        error.details.map((item) => item.message).join(", "),
      );
    }

    return value;
  };

  static validateCoach = async (coachId) => {
    const coach = await User.findOne({
      _id: coachId,
      role: "COACH",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    });

    if (!coach) {
      throw new ApiError(403, "Coach must be active, approved and not deleted");
    }

    return coach;
  };

  static validateMatch = async (matchId) => {
    const match = await Match.findById(matchId);

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    if (match.status !== "COMPLETED") {
      throw new ApiError(
        400,
        "Performance can only be recorded after match completion",
      );
    }

    return match;
  };

  static validatePlayer = async ({ playerId, team, tournamentId }) => {
    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    });

    if (!player) {
      throw new ApiError(404, "Approved active player not found");
    }

    const isTeamPlayer = team.players.some(
      (id) => id.toString() === playerId.toString(),
    );

    if (!isTeamPlayer) {
      throw new ApiError(400, "Player does not belong to this team");
    }

    if (!player.sports.includes(team.sport)) {
      throw new ApiError(400, "Player is not registered for this sport");
    }

    const registration = await TournamentRegistration.findOne({
      tournamentId,
      playerId,
      status: "APPROVED",
    });

    if (!registration) {
      throw new ApiError(
        400,
        "Player does not have approved tournament registration",
      );
    }

    return player;
  };

  static validateTeam = async ({ teamId, coachId, match, tournament }) => {
    const team = await Team.findOne({
      _id: teamId,
      coachId,
      status: "ACTIVE",
    });

    if (!team) {
      throw new ApiError(403, "Active team not found under this coach");
    }

    const isMatchTeam =
      team._id.toString() === match.teamAId.toString() ||
      team._id.toString() === match.teamBId.toString();

    if (!isMatchTeam) {
      throw new ApiError(400, "Team is not participating in this match");
    }

    if (team.sport !== tournament.sport) {
      throw new ApiError(400, "Team sport does not match tournament sport");
    }

    return team;
  };

  static createPerformance = async ({ coachId, data }) => {
    await this.validateCoach(coachId);

    const match = await this.validateMatch(data.matchId);

    const tournament = await Tournament.findById(match.tournamentId);

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    const team = await this.validateTeam({
      teamId: data.teamId,
      coachId,
      match,
      tournament,
    });

    await this.validatePlayer({
      playerId: data.playerId,
      team,
      tournamentId: tournament._id,
    });

    const stats = this.validateStats(team.sport, data.stats);

    const slug = await createUniqueSlug(
      PlayerPerformance,
      `${match.name}-${team.name}-${data.playerId}`,
    );

    try {
      const performance = await PlayerPerformance.create({
        matchId: match._id,
        tournamentId: tournament._id,
        playerId: data.playerId,
        teamId: team._id,
        coachId,
        sport: team.sport,
        stats,
        rating: data.rating ?? null,
        remarks: data.remarks ?? null,
        recordedBy: coachId,
        slug,
      });

      return performance;
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(
          409,
          "Performance already recorded for this player in this match",
        );
      }

      throw error;
    }
  };

  static getSinglePerformance = async ({ identifier, userId, role }) => {
    const performance = await PlayerPerformance.findOne(
      this.getPerformanceQuery(identifier),
    );

    if (!performance) {
      throw new ApiError(404, "Performance record not found");
    }

    if (
      role === "PLAYER" &&
      performance.playerId.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You cannot access anther player's performance");
    }

    if (
      role === "COACH" &&
      performance.coachId.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You cannot access another coach's performance");
    }

    if (role === "MANAGER") {
      const team = await Team.findOne({
        _id: performance.teamId,
        managerId: userId,
      });

      if (!team) {
        throw new ApiError(403, "Performance is not under your management");
      }
    }

    return performance;
  };

  static getAllPerformances = async ({
    userId,
    role,
    page = 1,
    limit = 10,
    player,
    match,
    tournament,
    team,
    sport,
    sort = "newest",
  }) => {
    const filter = {};

    if (player) filter.playerId = new mongoose.Types.ObjectId(player);
    if (match) filter.matchId = new mongoose.Types.ObjectId(match);
    if (tournament)
      filter.tournamentId = new mongoose.Types.ObjectId(tournament);
    if (team) filter.teamId = new mongoose.Types.ObjectId(team);
    if (sport) filter.sport = sport;

    if (role === "PLAYER") {
      filter.playerId = new mongoose.Types.ObjectId(userId);
    }

    if (role === "COACH") {
      filter.coachId = new mongoose.Types.ObjectId(userId);
    }

    if (role === "MANAGER") {
      const managedTeams = await Team.find({
        managerId: userId,
      }).select("_id");

      filter.teamId = {
        $in: managedTeams.map((item) => item._id),
      };
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      rating: { rating: -1, createdAt: -1 },
    };

    const skip = (Number(page) - 1) * Number(limit);

    const pipeline = [
      {
        $match: filter,
      },

      {
        $sort: sortOptions[sort] || sortOptions.newest,
      },

      {
        $skip: skip,
      },

      {
        $limit: Number(limit),
      },

      {
        $lookup: {
          from: "users",
          localField: "playerId",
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
        $lookup: {
          from: "users",
          localField: "coachId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                email: 1,
              },
            },
          ],
          as: "coachDetails",
        },
      },

      {
        $unwind: {
          path: "$coachDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                slug: 1,
                sport: 1,
              },
            },
          ],
          as: "teamDetails",
        },
      },

      {
        $unwind: {
          path: "$teamDetails",
          preserveNullAndEmptyArrays: true,
        },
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
                round: 1,
                scheduledAt: 1,
                venue: 1,
                status: 1,
                scoreA: 1,
                scoreB: 1,
                winnerTeamId: 1,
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
        $lookup: {
          from: "tournaments",
          localField: "tournamentId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                slug: 1,
                sport: 1,
                format: 1,
              },
            },
          ],
          as: "tournamentDetails",
        },
      },

      {
        $unwind: {
          path: "$tournamentDetails",
          preserveNullAndEmptyArrays: true,
        },
      },
    ];

    const [performance, total] = await Promise.all([
      PlayerPerformance.aggregate(pipeline),

      PlayerPerformance.countDocuments(filter),
    ]);

    return {
      performance,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  };

  static updatePerformance = async ({ identifier, coachId, data }) => {
    const performance = await PlayerPerformance.findOne(
      this.getPerformanceQuery(identifier),
    );

    if (!performance) {
      throw new ApiError(404, "Performance record not found");
    }

    if (performance.coachId.toString() !== coachId.toString()) {
      throw new ApiError(403, "You cannot update this performance record");
    }

    if (data.stats) {
      const validateStats = this.validateStats(performance.sport, data.stats);

      performance.stats = validateStats;
    }

    if (data.rating !== undefined) {
      performance.rating = data.rating;
    }

    if (data.remarks !== undefined) {
      performance.remarks = data.remarks;
    }

    await performance.save();

    return performance;
  };

  static deletePerformance = async ({ identifier, coachId }) => {
    const performance = await PlayerPerformance.findOne(
      this.getPerformanceQuery(identifier),
    );

    if (!performance) {
      throw new ApiError(404, "Performance record not found");
    }

    if (performance.coachId.toString() !== coachId.toString()) {
      throw new ApiError(403, "You cannot delete this performance record");
    }

    await PlayerPerformance.deleteOne({
      _id: performance._id,
    });

    return true;
  };
}

module.exports = PerformanceService;
