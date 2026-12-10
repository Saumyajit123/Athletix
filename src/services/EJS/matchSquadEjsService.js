const mongoose = require("mongoose");

const Match = require("../../models/match");
const MatchSquad = require("../../models/matchSquad");
const Team = require("../../models/team");
const MatchSquadService = require("../matchSquadService");

class MatchSquadEjsService {
  static getRole = (user) =>
    String(user?.role || user?.roleName || "").toUpperCase();

  static getUserId = (user) => user?._id || user?.id;

  static parsePlayers = (players) => {
    if (!players) return [];

    const rows = Array.isArray(players)
      ? players
      : Object.keys(players)
          .sort((a, b) => Number(a) - Number(b))
          .map((key) => players[key]);

    return rows
      .filter((row) => row && row.playerId)
      .map((row) => ({
        playerId: row.playerId,
        position: row.position || "",
        isStarting: row.isStarting === "on" || row.isStarting === true,
        isCaptain: row.isCaptain === "on" || row.isCaptain === true,
        jerseyNumber: row.jerseyNumber ? Number(row.jerseyNumber) : null,
        selectionNotes: row.selectionNotes || "",
      }));
  };

  static getMatchesAndTeams = async (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    const teamQuery = {
      status: "ACTIVE",
      isDeleted: { $ne: true },
    };

    if (role === "COACH") teamQuery.coachId = userId;
    if (role === "MANAGER") teamQuery.managerId = userId;

    const teams = await Team.aggregate([
      { $match: teamQuery },
      { $sort: { name: 1 } },
      {
        $project: {
          name: 1,
          sport: 1,
          coachId: 1,
          managerId: 1,
        },
      },
    ]);

    const teamIds = teams.map((team) => team._id);

    const matchQuery = {
      status: { $in: ["SCHEDULED", "POSTPONED"] },
    };

    if (role !== "ADMIN") {
      matchQuery.$or = [
        { teamAId: { $in: teamIds } },
        { teamBId: { $in: teamIds } },
      ];
    }

    const matches = await Match.aggregate([
      { $match: matchQuery },
      { $sort: { scheduledAt: 1 } },
      {
        $lookup: {
          from: "teams",
          localField: "teamAId",
          foreignField: "_id",
          as: "teamA",
        },
      },
      { $unwind: { path: "$teamA", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "teams",
          localField: "teamBId",
          foreignField: "_id",
          as: "teamB",
        },
      },
      { $unwind: { path: "$teamB", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "tournaments",
          localField: "tournamentId",
          foreignField: "_id",
          as: "tournament",
        },
      },
      { $unwind: { path: "$tournament", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: 1,
          slug: 1,
          scheduledAt: 1,
          venue: 1,
          status: 1,
          teamAId: 1,
          teamBId: 1,
          "teamA.name": 1,
          "teamB.name": 1,
          "tournament.name": 1,
        },
      },
    ]);

    return { matches, teams };
  };

  static getList = async (user, filters = {}) => {
    const result = await MatchSquadService.getAllSquads({
      filters: {
        matchId: filters.matchId || undefined,
        teamId: filters.teamId || undefined,
        squadStatus: filters.squadStatus || undefined,
        page: Math.max(1, Number(filters.page) || 1),
        limit: Math.min(100, Math.max(1, Number(filters.limit) || 10)),
      },
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const ids = (result.squads || []).map((item) => item._id);

    const squads = await MatchSquad.aggregate([
      { $match: { _id: { $in: ids } } },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "matches",
          localField: "matchId",
          foreignField: "_id",
          as: "match",
        },
      },
      { $unwind: { path: "$match", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          as: "team",
        },
      },
      { $unwind: { path: "$team", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "coachId",
          foreignField: "_id",
          as: "coach",
        },
      },
      { $unwind: { path: "$coach", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          matchId: 1,
          teamId: 1,
          sport: 1,
          players: 1,
          squadStatus: 1,
          squadNotes: 1,
          submittedAt: 1,
          lockedAt: 1,
          createdAt: 1,
          "match.name": 1,
          "match.scheduledAt": 1,
          "team.name": 1,
          "coach.name": 1,
        },
      },
    ]);

    return {
      squads,
      pagination: result.pagination,
      filters,
    };
  };

  static getFormData = async (user) => {
    return this.getMatchesAndTeams(user);
  };

  static getAvailability = async (user, matchId, teamId) => {
    return MatchSquadService.getMatchAvailability({
      matchId,
      teamId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static getDetails = async (user, squadId) => {
    if (!mongoose.Types.ObjectId.isValid(squadId)) {
      throw new Error("Invalid squad ID");
    }

    const document = await MatchSquad.findOne({
      _id: squadId,
      isDeleted: false,
    });

    if (!document) throw new Error("Squad not found");

    await MatchSquadService.getSquad({
      matchId: document.matchId,
      teamId: document.teamId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const result = await MatchSquad.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(squadId),
          isDeleted: false,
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
      { $unwind: "$match" },
      {
        $lookup: {
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          as: "team",
        },
      },
      { $unwind: "$team" },
      {
        $lookup: {
          from: "users",
          localField: "players.playerId",
          foreignField: "_id",
          as: "playerDocs",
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
      { $unwind: { path: "$coach", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          matchId: 1,
          teamId: 1,
          sport: 1,
          players: 1,
          squadStatus: 1,
          squadNotes: 1,
          submittedAt: 1,
          lockedAt: 1,
          match: 1,
          team: 1,
          playerDocs: { _id: 1, name: 1, email: 1 },
          coach: { _id: 1, name: 1 },
        },
      },
    ]);

    if (!result.length) throw new Error("Squad not found");

    const data = result[0];

    data.players = data.players.map((entry) => ({
      ...entry,
      player:
        data.playerDocs.find(
          (player) => String(player._id) === String(entry.playerId),
        ) || null,
    }));

    return data;
  };

  static create = async (user, body) => {
    const players = this.parsePlayers(body.players);

    return MatchSquadService.createSquad({
      data: {
        matchId: body.matchId,
        teamId: body.teamId,
        players,
        squadNotes: body.squadNotes || "",
      },
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static update = async (user, squadId, body) => {
    const data = {};

    if (body.players !== undefined) {
      data.players = this.parsePlayers(body.players);
    }

    if (body.squadNotes !== undefined) {
      data.squadNotes = body.squadNotes;
    }

    return MatchSquadService.updateSquad({
      squadId,
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static submit = async (user, squadId) =>
    MatchSquadService.submitSquad({
      squadId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

  static lock = async (user, squadId) =>
    MatchSquadService.lockSquad({
      squadId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

  static remove = async (user, squadId) =>
    MatchSquadService.deleteSquad({
      squadId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
}

module.exports = MatchSquadEjsService;
