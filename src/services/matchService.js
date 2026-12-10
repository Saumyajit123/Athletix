const mongoose = require("mongoose");

const Match = require("../models/match");
const Team = require("../models/team");
const Tournament = require("../models/tournament");
const TournamentRegistration = require("../models/tournamentRegistration");
const ApiError = require("../utils/apiError");
const createUniqueSlug = require("../utils/createUniqueSlug");

class MatchService {
  static getMatchQuery = (identifier) => {
    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      return {
        _id: new mongoose.Types.ObjectId(identifier),
      };
    }

    return {
      slug: identifier.toLowerCase(),
    };
  };

  static getTournamentQuery = (identifier) => {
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

  static getTeam = async (identifier, managerId) => {
    const query = /^[0-9a-fA-F]{24}$/.test(identifier)
      ? { _id: identifier }
      : { slug: identifier.toLowerCase() };

    const team = await Team.findOne({
      ...query,
      managerId,
    });

    if (!team) {
      throw new ApiError(
        404,
        `Team $[identifier] not found under your management`,
      );
    }

    return team;
  };

  static teamEligibility = async (team, tournamentId) => {
    if (!team.players.length) {
      throw new ApiError(400, "${team.name} does not have any players");
    }

    const approvedRegistrations = await TournamentRegistration.countDocuments({
      tournamentId,
      playerId: { $in: team.players },
      status: "APPROVED",
    });

    if (approvedRegistrations !== team.players.length) {
      throw new ApiError(
        400,
        `All players of ${team.name} must have approved tournament registrations`,
      );
    }
  };

  static createMatch = async ({ tournamentIdentifier, managerId, data }) => {
    const tournament = await Tournament.findOne({
      ...this.getTournamentQuery(tournamentIdentifier),
      createdBy: managerId,
      status: "APPROVED",
    });

    if (!tournament) {
      throw new ApiError(
        404,
        "Approved tournament not found under your management",
      );
    }

    const scheduledAt = new Date(data.scheduledAt);

    if (
      scheduledAt < tournament.startDate ||
      scheduledAt > tournament.endDate
    ) {
      throw new ApiError(400, "Match date must be within the tournament dates");
    }

    const [teamA, teamB] = await Promise.all([
      this.getTeam(data.teamA, managerId),
      this.getTeam(data.teamB, managerId),
    ]);

    if (teamA._id.equals(teamB._id)) {
      throw new ApiError(400, "A team cannot play against itself");
    }

    if (teamA.status !== "ACTIVE" || teamB.status !== "ACTIVE") {
      throw new ApiError(400, "Both teams must be active");
    }

    if (teamA.sport !== tournament.sport || teamB.sport !== tournament.sport) {
      throw new ApiError(400, "Both teams must belong to the tournament sport");
    }

    await Promise.all([
      this.teamEligibility(teamA, tournament._id),
      this.teamEligibility(teamB, tournament._id),
    ]);

    const existingMatch = await Match.findOne({
      tournamentId: tournament._id,
      round: data.round.trim(),
      $or: [
        {
          teamAId: teamA._id,
          teamBId: teamB._id,
        },
        {
          teamAId: teamB._id,
          teamBId: teamA._id,
        },
      ],
    });

    if (existingMatch) {
      throw new ApiError(409, "These teams already have a match in this round");
    }

    const slug = await createUniqueSlug(
      Match,
      `${tournament.name}-${teamA.name}-${teamB.name}-${data.round}`,
    );

    const match = await Match.create({
      name: data.name || `${teamA.name} vs ${teamB.name}`,
      slug,
      tournamentId: tournament._id,
      teamAId: teamA._id,
      teamBId: teamB._id,
      round: data.round.trim(),
      scheduledAt,
      venue: data.venue.trim(),
      createdBy: managerId,
      status: "SCHEDULED",
    });

    return match;
  };

  static getAllMatches = async ({
    userId,
    role,
    page = 1,
    limit = 10,
    status,
    tournament,
    team,
    round,
  }) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

    const filter = {};

    if (role === "MANAGER") {
      filter.createdBy = userId;
    }

    if (status) {
      filter.round = round;
    }

    if (tournament) {
      const tournamentData = await Tournament.findOne(
        this.getTournamentQuery(tournament),
      ).select("_id");

      if (!tournamentData) {
        throw new ApiError(404, "Tournament not found");
      }

      filter.tournamentId = tournamentData._id;
    }

    if (team) {
      const teamData = await Team.findOne(
        /^[0-9a-fA-F]{24}$/.test(team)
          ? { _id: team }
          : { slug: team.toLowerCase() },
      ).select("_id");

      if (!teamData) {
        throw new ApiError(404, "Team not found");
      }

      filter.$or = [{ teamAId: teamData._id }, { teamBId: teamData._id }];
    }

    const [matches, total] = await Promise.all([
      Match.aggregate([
        { $match: filter },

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
          $unwind: "$teamA",
        },

        {
          $unwind: "$teamB",
        },

        {
          $unwind: "$tournament",
        },

        {
          $sort: {
            scheduledAt: 1,
          },
        },

        {
          $skip: (currentPage - 1) * pageLimit,
        },

        {
          $limit: pageLimit,
        },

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
            resultSummary: 1,

            "teamA._id": 1,
            "teamA.name": 1,
            "teamA.slug": 1,

            "teamB._id": 1,
            "teamB.name": 1,
            "teamB.slug": 1,

            "tournament._id": 1,
            "tournament.name": 1,
            "tournament.slug": 1,
          },
        },
      ]),

      Match.countDocuments(filter),
    ]);

    return {
      matches,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      },
    };
  };

  static getMatchIdentifier = async (identifier, userId, role) => {
    const query = this.getMatchQuery(identifier);

    if (role === "MANAGER") {
      query.createdBy = userId;
    }

    const match = await Match.aggregate([
      {
        $match: {
          ...query,
          ...(role === "MANAGER" && {
            createdBy: new mongoose.Types.ObjectId(userId),
          }),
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
        $unwind: "$teamA",
      },

      {
        $unwind: "$teamB",
      },

      {
        $unwind: "$tournament",
      },
    ]);

    if (!match.length) {
      throw new ApiError(404, "Match not found");
    }

    return match[0];
  };

  static updateMatch = async ({ identifier, managerId, data }) => {
    const match = await Match.findOne({
      ...this.getMatchQuery(identifier),
      createdBy: managerId,
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    if (!["SCHEDULED", "POSTPONED"].includes(match.status)) {
      throw new ApiError(
        400,
        "Only scheduled or postponed matches can be updated",
      );
    }

    const tournament = await Tournament.findById(match.tournamentId).select(
      "startDate endDate",
    );

    const scheduledAt = new Date(data.scheduledAt || match.scheduledAt);

    if (
      scheduledAt < tournament.startDate ||
      scheduledAt > tournament.endDate
    ) {
      throw new ApiError(400, "Match date must be within tournament dates");
    }

    const updatedMatch = await Match.findByIdAndUpdate(
      match._id,
      {
        $set: {
          ...data,
          scheduledAt,
          status: "SCHEDULED",
          statusReason: null,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    return updatedMatch;
  };

  static startMatch = async ({ identifier, managerId }) => {
    const match = await Match.findOne({
      ...this.getMatchQuery(identifier),
      createdBy: managerId,
      status: "SCHEDULED",
    });

    if (!match) {
      throw new ApiError(404, "Scheduled match not found");
    }

    match.status = "LIVE";

    await match.save();

    return match;
  };

  static completeMatch = async ({
    identifier,
    managerId,
    scoreA,
    scoreB,
    resultSummary,
  }) => {
    const match = await Match.findOne({
      ...this.getMatchQuery(identifier),
      createdBy: managerId,
      status: "LIVE",
    });

    if (!match) {
      throw new ApiError(404, "Live match not found");
    }

    let winnerTeamId = null;

    if (scoreA > scoreB) {
      winnerTeamId = match.teamAId;
    } else if (scoreB > scoreA) {
      winnerTeamId = match.teamBId;
    }

    match.scoreA = scoreA;
    match.scoreB = scoreB;
    match.winnerTeamId = winnerTeamId;
    match.resultSummary = resultSummary || null;
    match.status = "COMPLETED";

    await match.save();

    return match;
  };

  static cancelMatch = async ({
    identifier,
    managerId,
    status,
    statusReason,
  }) => {
    const match = await Match.findOne({
      ...this.getMatchQuery(identifier),
      createdBy: managerId,
      status: "SCHEDULED",
    });

    if (!match) {
      throw new ApiError(404, "Scheduled match not found");
    }

    match.status = status;
    match.statusReason = statusReason;

    await match.save();

    return match;
  };
}

module.exports = MatchService;
