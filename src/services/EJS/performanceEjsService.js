const mongoose = require("mongoose");

const Performance = require("../../models/performance");
const Match = require("../../models/match");
const Team = require("../../models/team");
const User = require("../../models/user");
const Tournament = require("../../models/tournament");
const TournamentRegistration = require("../../models/tournamentRegistration");

const PerformanceService = require("../performanceService");
const { sportStats } = require("../../validations/performanceValidation");

class PerformanceEjsService {
  static getRole = (user) => user.role || user.roleName;

  static getUserId = (user) => user._id || user.id;

  static getIdentifierQuery = (identifier) => {
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      return { _id: identifier };
    }

    return { slug: String(identifier).toLowerCase() };
  };

  static getFormData = async (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    if (role !== "COACH") {
      return { teams: [], matches: [], players: [], sports: [] };
    }

    const teams = await Team.find({
      coachId: userId,
      status: "ACTIVE",
    })
      .select("name slug sport players")
      .lean();

    const teamIds = teams.map((team) => team._id);

    const matches = await Match.aggregate([
      {
        $match: {
          status: "COMPLETED",
          $or: [{ teamAId: { $in: teamIds } }, { teamBId: { $in: teamIds } }],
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
        $project: {
          name: 1,
          slug: 1,
          scheduledAt: 1,
          venue: 1,
          teamAId: 1,
          teamBId: 1,
          tournamentId: 1,
          teamA: { $arrayElemAt: ["$teamA", 0] },
          teamB: { $arrayElemAt: ["$teamB", 0] },
          tournament: { $arrayElemAt: ["$tournament", 0] },
        },
      },
      { $sort: { scheduledAt: -1 } },
    ]);

    const playerIds = [
      ...new Set(
        teams.flatMap((team) =>
          (team.players || []).map((id) => id.toString()),
        ),
      ),
    ];

    const players = await User.find({
      _id: { $in: playerIds },
      role: "PLAYER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    })
      .select("name email sports profileImage")
      .sort({ name: 1 })
      .lean();

    return {
      teams,
      matches,
      players,
      sports: Object.keys(sportStats),
    };
  };

  static getList = async (user, query = {}) => {
    const role = this.getRole(user);

    const page = Math.max(1, Number(query.page) || 1);
    const limit = 10;

    const filters = {
      page,
      limit,
      sort: ["newest", "oldest", "rating"].includes(query.sort)
        ? query.sort
        : "newest",
      sport: Object.keys(sportStats).includes(query.sport)
        ? query.sport
        : undefined,
    };

    const result = await PerformanceService.getAllPerformances({
      userId: this.getUserId(user),
      role,
      ...filters,
    });

    return {
      performances: result.performance,
      pagination: result.pagination,
      query: {
        ...query,
        page,
        sort: filters.sort,
        sport: filters.sport || "",
      },
      role,
    };
  };

  static getDetails = async (user, identifier) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    const record = await PerformanceService.getSinglePerformance({
      identifier,
      userId,
      role,
    });

    const [result] = await Performance.aggregate([
      { $match: { _id: record._id } },
      {
        $lookup: {
          from: "users",
          localField: "playerId",
          foreignField: "_id",
          as: "player",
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
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          as: "team",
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
        $lookup: {
          from: "tournaments",
          localField: "tournamentId",
          foreignField: "_id",
          as: "tournament",
        },
      },
      {
        $project: {
          slug: 1,
          sport: 1,
          stats: 1,
          rating: 1,
          remarks: 1,
          createdAt: 1,
          updatedAt: 1,
          player: { $arrayElemAt: ["$player", 0] },
          coach: { $arrayElemAt: ["$coach", 0] },
          team: { $arrayElemAt: ["$team", 0] },
          match: { $arrayElemAt: ["$match", 0] },
          tournament: { $arrayElemAt: ["$tournament", 0] },
        },
      },
    ]);

    if (!result) {
      throw new Error("Performance details could not be loaded");
    }

    return result;
  };

  static create = async (user, data) => {
    return PerformanceService.createPerformance({
      coachId: this.getUserId(user),
      data: {
        matchId: data.matchId,
        teamId: data.teamId,
        playerId: data.playerId,
        rating:
          data.rating === "" || data.rating === undefined
            ? null
            : Number(data.rating),
        remarks: data.remarks || null,
        stats: data.stats || {},
      },
    });
  };

  static update = async (user, identifier, data) => {
    return PerformanceService.updatePerformance({
      identifier,
      coachId: this.getUserId(user),
      data: {
        rating:
          data.rating === "" || data.rating === undefined
            ? null
            : Number(data.rating),
        remarks: data.remarks || null,
        stats: data.stats || {},
      },
    });
  };

  static delete = async (user, identifier) => {
    return PerformanceService.deletePerformance({
      identifier,
      coachId: this.getUserId(user),
    });
  };

  static getEditData = async (user, identifier) => {
    const performance = await this.getDetails(user, identifier);

    if (
      this.getRole(user) !== "COACH" ||
      performance.coach?._id?.toString() !== this.getUserId(user).toString()
    ) {
      const error = new Error("You cannot edit this performance record");
      error.statusCode = 403;
      throw error;
    }

    return performance;
  };
}

module.exports = PerformanceEjsService;
