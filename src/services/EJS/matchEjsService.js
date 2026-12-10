const mongoose = require("mongoose");

const Match = require("../../models/match");
const Team = require("../../models/team");
const Tournament = require("../../models/tournament");
const TournamentRegistration = require("../../models/tournamentRegistration");

const ApiError = require("../../utils/apiError");
const createUniqueSlug = require("../../utils/createUniqueSlug");

class MatchEjsService {
  static getRole = (user) =>
    String(user?.role || user?.roleName || "").toUpperCase();

  static getUserId = (user) => user?._id || user?.id;

  static getIdentifierQuery = (identifier) => {
    if (
      mongoose.Types.ObjectId.isValid(identifier) &&
      String(new mongoose.Types.ObjectId(identifier)) === String(identifier)
    ) {
      return { _id: new mongoose.Types.ObjectId(identifier) };
    }

    return { slug: String(identifier).toLowerCase() };
  };

  static getTeamIdsForUser = async (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    if (role === "ADMIN") return null;

    if (role === "MANAGER") {
      const teams = await Team.find({ managerId: userId }).select("_id");
      return teams.map((team) => team._id);
    }

    if (role === "COACH") {
      const teams = await Team.find({ coachId: userId }).select("_id");
      return teams.map((team) => team._id);
    }

    if (role === "PLAYER") {
      const teams = await Team.find({ players: userId }).select("_id");
      return teams.map((team) => team._id);
    }

    throw new ApiError(403, "You are not allowed to access matches");
  };

  static getMatchScope = async (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    if (role === "ADMIN") return {};

    if (role === "MANAGER") {
      return { createdBy: userId };
    }

    const teamIds = await this.getTeamIdsForUser(user);

    if (!teamIds.length) {
      return { _id: { $exists: false } };
    }

    return {
      $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
    };
  };

  static getFormData = async (user) => {
    if (this.getRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can schedule matches");
    }

    const managerId = this.getUserId(user);

    const [tournaments, teams] = await Promise.all([
      Tournament.find({
        createdBy: managerId,
        status: "APPROVED",
      })
        .select("name slug sport venue startDate endDate")
        .sort({ startDate: 1 })
        .lean(),

      Team.find({
        managerId,
        status: "ACTIVE",
      })
        .select("name slug sport players")
        .sort({ name: 1 })
        .lean(),
    ]);

    return { tournaments, teams };
  };

  static getMatches = async (user, query = {}) => {
    const role = this.getRole(user);

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));

    const filter = await this.getMatchScope(user);

    if (query.status) {
      filter.status = query.status;
    }

    if (query.round) {
      filter.round = {
        $regex: String(query.round).trim(),
        $options: "i",
      };
    }

    if (query.search) {
      const search = String(query.search).trim();

      const related = await Promise.all([
        Team.find({ name: { $regex: search, $options: "i" } }).select("_id"),
        Tournament.find({
          name: { $regex: search, $options: "i" },
        }).select("_id"),
      ]);

      const teamIds = related[0].map((item) => item._id);
      const tournamentIds = related[1].map((item) => item._id);

      const searchConditions = [
        { name: { $regex: search, $options: "i" } },
        { round: { $regex: search, $options: "i" } },
        { venue: { $regex: search, $options: "i" } },
        ...(teamIds.length
          ? [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }]
          : []),
        ...(tournamentIds.length
          ? [{ tournamentId: { $in: tournamentIds } }]
          : []),
      ];

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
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
        { $skip: (page - 1) * limit },
        { $limit: limit },
      ]),

      Match.countDocuments(filter),
    ]);

    return {
      matches,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        status: query.status || "",
        round: query.round || "",
        search: query.search || "",
      },
      role,
    };
  };

  static getMatchDetails = async (user, identifier) => {
    const scope = await this.getMatchScope(user);

    const match = await Match.aggregate([
      {
        $match: {
          ...this.getIdentifierQuery(identifier),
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
    ]);

    if (!match.length) {
      throw new ApiError(404, "Match not found");
    }

    return match[0];
  };

  static getManagerMatch = async (identifier, managerId) => {
    const match = await Match.findOne({
      ...this.getIdentifierQuery(identifier),
      createdBy: managerId,
    });

    if (!match) {
      throw new ApiError(404, "Match not found under your management");
    }

    return match;
  };

  static validateTeamRegistration = async (team, tournamentId) => {
    if (!team.players || !team.players.length) {
      throw new ApiError(400, `${team.name} does not have any players`);
    }

    const approvedCount = await TournamentRegistration.countDocuments({
      tournamentId,
      playerId: { $in: team.players },
      status: "APPROVED",
    });

    if (approvedCount !== team.players.length) {
      throw new ApiError(
        400,
        `All players of ${team.name} must have approved tournament registrations`,
      );
    }
  };

  static createMatch = async (user, data) => {
    if (this.getRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can schedule matches");
    }

    const managerId = this.getUserId(user);

    const tournament = await Tournament.findOne({
      ...this.getIdentifierQuery(data.tournamentIdentifier),
      createdBy: managerId,
      status: "APPROVED",
    });

    if (!tournament) {
      throw new ApiError(404, "Approved tournament not found");
    }

    const teamA = await Team.findOne({
      ...this.getIdentifierQuery(data.teamA),
      managerId,
      status: "ACTIVE",
    });

    const teamB = await Team.findOne({
      ...this.getIdentifierQuery(data.teamB),
      managerId,
      status: "ACTIVE",
    });

    if (!teamA || !teamB) {
      throw new ApiError(404, "One or both active teams were not found");
    }

    if (teamA._id.equals(teamB._id)) {
      throw new ApiError(400, "A team cannot play against itself");
    }

    if (teamA.sport !== tournament.sport || teamB.sport !== tournament.sport) {
      throw new ApiError(400, "Both teams must belong to the tournament sport");
    }

    const scheduledAt = new Date(data.scheduledAt);

    if (Number.isNaN(scheduledAt.getTime())) {
      throw new ApiError(400, "Please provide a valid match date");
    }

    if (
      scheduledAt < tournament.startDate ||
      scheduledAt > tournament.endDate
    ) {
      throw new ApiError(400, "Match date must be within the tournament dates");
    }

    await Promise.all([
      this.validateTeamRegistration(teamA, tournament._id),
      this.validateTeamRegistration(teamB, tournament._id),
    ]);

    const round = String(data.round || "").trim();

    const duplicate = await Match.findOne({
      tournamentId: tournament._id,
      round,
      $or: [
        { teamAId: teamA._id, teamBId: teamB._id },
        { teamAId: teamB._id, teamBId: teamA._id },
      ],
    });

    if (duplicate) {
      throw new ApiError(409, "These teams already have a match in this round");
    }

    const slug = await createUniqueSlug(
      Match,
      `${tournament.name}-${teamA.name}-${teamB.name}-${round}`,
    );

    return Match.create({
      name: String(data.name || "").trim() || `${teamA.name} vs ${teamB.name}`,
      slug,
      tournamentId: tournament._id,
      teamAId: teamA._id,
      teamBId: teamB._id,
      round,
      scheduledAt,
      venue: String(data.venue || tournament.venue).trim(),
      createdBy: managerId,
      status: "SCHEDULED",
    });
  };

  static updateMatch = async (user, identifier, data) => {
    if (this.getRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can update matches");
    }

    const match = await this.getManagerMatch(identifier, this.getUserId(user));

    if (!["SCHEDULED", "POSTPONED"].includes(match.status)) {
      throw new ApiError(
        400,
        "Only scheduled or postponed matches can be edited",
      );
    }

    const tournament = await Tournament.findById(match.tournamentId);

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    const scheduledAt = new Date(data.scheduledAt || match.scheduledAt);

    if (
      scheduledAt < tournament.startDate ||
      scheduledAt > tournament.endDate
    ) {
      throw new ApiError(400, "Match date must be within the tournament dates");
    }

    if (data.name !== undefined) match.name = String(data.name).trim();
    if (data.round !== undefined) match.round = String(data.round).trim();
    if (data.venue !== undefined) match.venue = String(data.venue).trim();

    match.scheduledAt = scheduledAt;
    match.status = "SCHEDULED";
    match.statusReason = null;

    await match.save();

    return match;
  };

  static startMatch = async (user, identifier) => {
    if (this.getRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can start matches");
    }

    const match = await this.getManagerMatch(identifier, this.getUserId(user));

    if (match.status !== "SCHEDULED") {
      throw new ApiError(400, "Only scheduled matches can be started");
    }

    match.status = "LIVE";
    await match.save();

    return match;
  };

  static completeMatch = async (user, identifier, data) => {
    if (this.getRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can submit match results");
    }

    const match = await this.getManagerMatch(identifier, this.getUserId(user));

    if (match.status !== "LIVE") {
      throw new ApiError(400, "Only live matches can be completed");
    }

    const scoreA = Number(data.scoreA);
    const scoreB = Number(data.scoreB);

    if (
      !Number.isFinite(scoreA) ||
      !Number.isFinite(scoreB) ||
      scoreA < 0 ||
      scoreB < 0
    ) {
      throw new ApiError(400, "Please enter valid match scores");
    }

    match.scoreA = scoreA;
    match.scoreB = scoreB;

    if (scoreA > scoreB) {
      match.winnerTeamId = match.teamAId;
    } else if (scoreB > scoreA) {
      match.winnerTeamId = match.teamBId;
    } else {
      match.winnerTeamId = null;
    }

    match.resultSummary = String(data.resultSummary || "").trim() || null;
    match.status = "COMPLETED";

    await match.save();

    return match;
  };

  static changeMatchStatus = async (user, identifier, data) => {
    if (this.getRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can change match status");
    }

    if (!["CANCELLED", "POSTPONED"].includes(data.status)) {
      throw new ApiError(400, "Invalid match status");
    }

    const match = await this.getManagerMatch(identifier, this.getUserId(user));

    if (!["SCHEDULED", "POSTPONED"].includes(match.status)) {
      throw new ApiError(
        400,
        "Only scheduled or postponed matches can be changed",
      );
    }

    match.status = data.status;
    match.statusReason = String(data.statusReason || "").trim();

    await match.save();

    return match;
  };
}

module.exports = MatchEjsService;
