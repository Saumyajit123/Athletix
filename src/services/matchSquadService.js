const MatchSquad = require("../models/matchSquad");
const Match = require("../models/match");
const Team = require("../models/team");
const User = require("../models/user");
const PlayerInjury = require("../models/playerInjury");
const ApiError = require("../utils/apiError");

class MatchSquadService {
  static findMatch = async (matchId) => {
    const match = await Match.findOne({
      _id: matchId,
      isDeleted: { $ne: true },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    return match;
  };

  static findTeam = async (teamId) => {
    const team = await Team.findOne({
      _id: teamId,
      status: "ACTIVE",
      isDeleted: { $ne: true },
    });

    if (!team) {
      throw new ApiError(404, "Active team not found");
    }

    return team;
  };

  static validateMatchTeam = async ({ match, teamId }) => {
    const matchTeams = [match.teamAId?.toString(), match.teamBId?.toString()];

    if (!matchTeams.includes(teamId.toString())) {
      throw new ApiError(400, "This team is not participating in the match");
    }
  };

  static validateCoachAccess = async ({ team, userId }) => {
    if (team.coachId?.toString() !== userId.toString()) {
      throw new ApiError(403, "You are not the assigned coach of this team");
    }
  };

  static validateManagerAccess = async ({ team, userId }) => {
    if (team.managerId?.toString() !== userId.toString()) {
      throw new ApiError(403, "You are not the manager of this team");
    }
  };

  static validateTeamAccess = async ({ team, userId, role }) => {
    if (role === "ADMIN") return true;

    if (role === "COACH") {
      await this.validateCoachAccess({ team, userId });
      return true;
    }

    if (role === "MANAGER") {
      await this.validateManagerAccess({ team, userId });
      return true;
    }

    throw new ApiError(403, "You are not authorized to manage this team squad");
  };

  static checkPlayerInjury = async (playerId) => {
    const activeInjuries = await PlayerInjury.find({
      playerId,
      isDeleted: false,
      status: {
        $in: [
          "REPORTED",
          "UNDER_TREATMENT",
          "RECOVERING",
          "RETURN_REVIEW",
          "CHRONIC",
        ],
      },
    });

    return activeInjuries;
  };

  static checkPlayerEligibility = async ({ playerId, team }) => {
    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    });

    if (!player) {
      return {
        eligible: false,
        reason: "Player is not active or approved",
      };
    }

    const isMember = team.players.some(
      (teamPlayerId) => teamPlayerId.toString() === playerId.toString(),
    );

    if (!isMember) {
      return {
        eligible: false,
        reason: "Player does not belong to this team",
      };
    }

    const injuries = await this.checkPlayerInjury(playerId);

    if (injuries.length > 0) {
      return {
        eligible: false,
        reason: "Player has an active injury record",
        injuries: injuries.map((injury) => ({
          injuryId: injury._id,
          status: injury.status,
          severity: injury.severity,
        })),
      };
    }

    return {
      eligible: true,
      reason: "Player is eligible",
      player,
    };
  };

  static getMatchAvailability = async ({ matchId, teamId, userId, role }) => {
    const match = await this.findMatch(matchId);
    const team = await this.findTeam(teamId);

    await this.validateMatchTeam({ match, teamId });
    await this.validateTeamAccess({ team, userId, role });

    const availability = [];

    for (const playerId of team.players) {
      const result = await this.checkPlayerEligibility({
        playerId,
        team,
      });

      availability.push({
        playerId,
        eligible: result.eligible,
        reason: result.reason,
        injuries: result.injuries || [],
        player: result.player
          ? {
              _id: result.player._id,
              name: result.player.name,
              sports: result.player.sports,
            }
          : null,
      });
    }

    const availablePlayers = availability.filter((player) => player.eligible);

    const unavailablePlayers = availability.filter(
      (player) => !player.eligible,
    );

    return {
      matchId,
      teamId,
      totalPlayers: availability.length,
      availableCount: availablePlayers.length,
      unavailableCount: unavailablePlayers.length,
      availablePlayers,
      unavailablePlayers,
    };
  };

  static validateSquadPlayers = async ({ players, team }) => {
    const playerIds = players.map((player) => player.playerId.toString());

    if (new Set(playerIds).size !== playerIds.length) {
      throw new ApiError(400, "Duplicate players are not allowed in the squad");
    }

    const captains = players.filter((player) => player.isCaptain);

    if (captains.length > 1) {
      throw new ApiError(400, "Only one captain can be selected");
    }

    const startingPlayers = players.filter((player) => player.isStarting);

    if (startingPlayers.length === 0) {
      throw new ApiError(400, "At least one starting player must be selected");
    }

    for (const player of players) {
      const eligibility = await this.checkPlayerEligibility({
        playerId: player.playerId,
        team,
      });

      if (!eligibility.eligible) {
        throw new ApiError(400, `${eligibility.reason}: ${player.playerId}`);
      }
    }

    return true;
  };

  static createSquad = async ({ data, userId, role }) => {
    const match = await this.findMatch(data.matchId);
    const team = await this.findTeam(data.teamId);

    await this.validateMatchTeam({
      match,
      teamId: data.teamId,
    });

    await this.validateTeamAccess({
      team,
      userId,
      role,
    });

    await this.validateSquadPlayers({
      players: data.players,
      team,
    });

    const existingSquad = await MatchSquad.findOne({
      matchId: data.matchId,
      teamId: data.teamId,
      isDeleted: false,
    });

    if (existingSquad) {
      throw new ApiError(409, "Squad already exists for this match and team");
    }

    const squad = await MatchSquad.create({
      matchId: match._id,
      teamId: team._id,
      coachId: team.coachId,
      managerId: team.managerId,
      sport: team.sport,
      players: data.players,
      squadNotes: data.squadNotes || "",
      squadStatus: "DRAFT",
    });

    return squad;
  };

  static getSquad = async ({ matchId, teamId, userId, role }) => {
    const match = await this.findMatch(matchId);
    const team = await this.findTeam(teamId);

    await this.validateMatchTeam({
      match,
      teamId,
    });

    await this.validateTeamAccess({
      team,
      userId,
      role,
    });

    const squad = await MatchSquad.findOne({
      matchId,
      teamId,
      isDeleted: false,
    });

    if (!squad) {
      throw new ApiError(404, "Squad not found");
    }

    return squad;
  };

  static updateSquad = async ({ squadId, data, userId, role }) => {
    const squad = await MatchSquad.findOne({
      _id: squadId,
      isDeleted: false,
    });

    if (!squad) {
      throw new ApiError(404, "Squad not found");
    }

    const team = await this.findTeam(squad.teamId);

    await this.validateTeamAccess({
      team,
      userId,
      role,
    });

    if (squad.squadStatus !== "DRAFT") {
      throw new ApiError(400, "Only draft squads can be updated");
    }

    if (data.players) {
      await this.validateSquadPlayers({
        players: data.players,
        team,
      });

      squad.players = data.players;
    }

    if (data.squadNotes !== undefined) {
      squad.squadNotes = data.squadNotes;
    }

    await squad.save();

    return squad;
  };

  static submitSquad = async ({ squadId, userId, role }) => {
    const squad = await MatchSquad.findOne({
      _id: squadId,
      isDeleted: false,
    });

    if (!squad) {
      throw new ApiError(404, "Squad not found");
    }

    const team = await this.findTeam(squad.teamId);

    await this.validateTeamAccess({
      team,
      userId,
      role,
    });

    if (squad.squadStatus !== "DRAFT") {
      throw new ApiError(400, "Only draft squads can be submitted");
    }

    await this.validateSquadPlayers({
      players: squad.players,
      team,
    });

    squad.squadStatus = "SUBMITTED";
    squad.submittedAt = new Date();
    squad.submittedBy = userId;

    await squad.save();

    return squad;
  };

  static lockSquad = async ({ squadId, userId, role }) => {
    const squad = await MatchSquad.findOne({
      _id: squadId,
      isDeleted: false,
    });

    if (!squad) {
      throw new ApiError(404, "Squad not found");
    }

    const team = await this.findTeam(squad.teamId);

    await this.validateTeamAccess({
      team,
      userId,
      role,
    });

    if (squad.squadStatus !== "SUBMITTED") {
      throw new ApiError(400, "Only submitted squads can be locked");
    }

    // Recheck eligibility immediately before locking
    await this.validateSquadPlayers({
      players: squad.players,
      team,
    });

    squad.squadStatus = "LOCKED";
    squad.lockedAt = new Date();

    await squad.save();

    return squad;
  };

  static deleteSquad = async ({ squadId, userId, role }) => {
    const squad = await MatchSquad.findOne({
      _id: squadId,
      isDeleted: false,
    });

    if (!squad) {
      throw new ApiError(404, "Squad not found");
    }

    const team = await this.findTeam(squad.teamId);

    await this.validateTeamAccess({
      team,
      userId,
      role,
    });

    if (squad.squadStatus !== "DRAFT") {
      throw new ApiError(400, "Only draft squads can be deleted");
    }

    squad.isDeleted = true;

    await squad.save();

    return squad;
  };

  static getAllSquads = async ({ filters, userId, role }) => {
    const { page = 1, limit = 10, ...otherFilters } = filters;

    const query = {
      isDeleted: false,
    };

    if (otherFilters.matchId) query.matchId = otherFilters.matchId;
    if (otherFilters.teamId) query.teamId = otherFilters.teamId;
    if (otherFilters.squadStatus) query.squadStatus = otherFilters.squadStatus;

    if (role === "COACH") {
      const teams = await Team.find({
        coachId: userId,
        status: "ACTIVE",
        isDeleted: { $ne: true },
      }).select("_id");

      query.teamId = {
        $in: teams.map((team) => team._id),
      };
    }

    if (role === "MANAGER") {
      const teams = await Team.find({
        managerId: userId,
        status: "ACTIVE",
        isDeleted: { $ne: true },
      }).select("_id");

      query.teamId = {
        $in: teams.map((team) => team._id),
      };
    }

    const skip = (page - 1) * limit;

    const [squads, total] = await Promise.all([
      MatchSquad.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),

      MatchSquad.countDocuments(query),
    ]);

    return {
      squads,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };
}

module.exports = MatchSquadService;
