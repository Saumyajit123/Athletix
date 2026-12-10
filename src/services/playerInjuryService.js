const PlayerInjury = require("../models/playerInjury");
const User = require("../models/user");
const Team = require("../models/team");
const Academy = require("../models/academy");
const ApiError = require("../utils/apiError");

class PlayerInjuryService {
  static findInjury = async (injuryId) => {
    const injury = await PlayerInjury.findOne({
      _id: injuryId,
      isDeleted: false,
    });

    if (!injury) {
      throw new ApiError(404, "Injury record not found");
    }

    return injury;
  };

  static validatePlayer = async (playerId) => {
    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      isDeleted: { $ne: true },
    });

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    return player;
  };

  static validateTeam = async ({ teamId, playerId }) => {
    if (!teamId) return null;

    const team = await Team.findOne({
      _id: teamId,
      status: "ACTIVE",
      isDeleted: { $ne: true },
    });

    if (!team) {
      throw new ApiError(404, "Active team not found");
    }

    if (
      playerId &&
      !team.players.some((id) => id.toString() === playerId.toString())
    ) {
      throw new ApiError(400, "Player does not belong to this team");
    }

    return team;
  };

  static validateAcademy = async (academyId) => {
    if (!academyId) return null;

    const academy = await Academy.findOne({
      _id: academyId,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    });

    if (!academy) {
      throw new ApiError(404, "Approved active academy not found");
    }

    return academy;
  };

  static validateManagerAccess = async ({ academyId, userId }) => {
    const academy = await this.validateAcademy(academyId);

    if (!academy) {
      throw new ApiError(404, "Academy not found");
    }

    if (academy.managerId?.toString() !== userId.toString()) {
      throw new ApiError(403, "You are not authorized to manage this academy");
    }

    return academy;
  };

  static validateCoachTeamAccess = async ({ coachId, teamId, playerId }) => {
    if (!teamId) {
      throw new ApiError(
        400,
        "Team ID is required for coach injury management",
      );
    }

    const team = await Team.findOne({
      _id: teamId,
      coachId,
      status: "ACTIVE",
      players: playerId,
      isDeleted: { $ne: true },
    });

    if (!team) {
      throw new ApiError(403, "Coach is not authorized to manage this player");
    }

    return team;
  };

  static validateInjuryAccess = async ({ injury, userId, role }) => {
    if (role === "ADMIN") return true;

    if (role === "PLAYER") {
      if (injury.playerId.toString() !== userId.toString()) {
        throw new ApiError(403, "You can only access your own injury records");
      }

      return true;
    }

    if (role === "MANAGER") {
      if (!injury.academyId) {
        throw new ApiError(
          403,
          "This injury is not associated with an academy",
        );
      }

      await this.validateManagerAccess({
        academyId: injury.academyId,
        userId,
      });

      return true;
    }

    if (role === "COACH") {
      await this.validateCoachTeamAccess({
        coachId: userId,
        teamId: injury.teamId,
        playerId: injury.playerId,
      });

      return true;
    }

    throw new ApiError(403, "Unauthorized access");
  };

  static createInjury = async ({ data, userId, role }) => {
    const player = await this.validatePlayer(data.playerId);

    let team = null;
    let academy = null;

    if (data.teamId) {
      team = await this.validateTeam({
        teamId: data.teamId,
        playerId: data.playerId,
      });
    }

    if (data.academyId) {
      academy = await this.validateAcademy(data.academyId);
    }

    if (role === "MANAGER") {
      if (!data.academyId) {
        throw new ApiError(
          400,
          "Academy ID is required for manager injury reporting",
        );
      }

      academy = await this.validateManagerAccess({
        academyId: data.academyId,
        userId,
      });
    }

    if (role === "COACH") {
      team = await this.validateCoachTeamAccess({
        coachId: userId,
        teamId: data.teamId,
        playerId: data.playerId,
      });

      if (!academy && team.managerId) {
        academy = null;
      }
    }

    if (
      data.expectedRecoveryDate &&
      new Date(data.expectedRecoveryDate) < new Date(data.injuryDate)
    ) {
      throw new ApiError(
        400,
        "Expected recovery date cannot be before injury date",
      );
    }

    const injury = await PlayerInjury.create({
      ...data,
      playerId: player._id,
      teamId: team?._id || data.teamId || null,
      academyId: academy?._id || data.academyId || null,
      reportedBy: userId,
      status: "REPORTED",
      progressPercentage: 0,
    });

    return injury;
  };

  static getAllInjuries = async ({ filters, userId, role }) => {
    const { page = 1, limit = 10, fromDate, toDate, ...otherFilters } = filters;

    const query = {
      isDeleted: false,
    };

    if (otherFilters.playerId) query.playerId = otherFilters.playerId;
    if (otherFilters.teamId) query.teamId = otherFilters.teamId;
    if (otherFilters.academyId) query.academyId = otherFilters.academyId;
    if (otherFilters.sport) query.sport = otherFilters.sport;
    if (otherFilters.severity) query.severity = otherFilters.severity;
    if (otherFilters.status) query.status = otherFilters.status;

    if (fromDate || toDate) {
      query.injuryDate = {};

      if (fromDate) query.injuryDate.$gte = new Date(fromDate);
      if (toDate) query.injuryDate.$lte = new Date(toDate);
    }

    if (role === "PLAYER") {
      query.playerId = userId;
    }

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

    // Manager sees injuries in their academies
    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: userId,
        status: "ACTIVE",
        isDeleted: { $ne: true },
      }).select("_id");

      query.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    const skip = (page - 1) * limit;

    const [injuries, total] = await Promise.all([
      PlayerInjury.find(query).sort({ injuryDate: -1 }).skip(skip).limit(limit),

      PlayerInjury.countDocuments(query),
    ]);

    return {
      injuries,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getInjuryById = async ({ injuryId, userId, role }) => {
    const injury = await this.findInjury(injuryId);

    await this.validateInjuryAccess({
      injury,
      userId,
      role,
    });

    return injury;
  };

  static updateInjury = async ({ injuryId, data, userId, role }) => {
    const injury = await this.findInjury(injuryId);

    await this.validateInjuryAccess({
      injury,
      userId,
      role,
    });

    if (injury.status === "RECOVERED") {
      throw new ApiError(400, "Recovered injury records cannot be modified");
    }

    if (data.expectedRecoveryDate) {
      if (new Date(data.expectedRecoveryDate) < new Date(injury.injuryDate)) {
        throw new ApiError(
          400,
          "Expected recovery date cannot be before injury date",
        );
      }
    }

    if (data.status === "RECOVERED") {
      throw new ApiError(
        400,
        "Use the return approval endpoint to mark recovery as completed",
      );
    }

    injury.set(data);

    await injury.save();

    return injury;
  };

  static addRecoveryUpdate = async ({ injuryId, data, userId, role }) => {
    const injury = await this.findInjury(injuryId);

    await this.validateInjuryAccess({
      injury,
      userId,
      role,
    });

    if (injury.status === "RECOVERED") {
      throw new ApiError(400, "Recovery is already completed");
    }

    if (data.status === "RECOVERED") {
      throw new ApiError(
        400,
        "Use return approval endpoint for recovery completion",
      );
    }

    injury.recoveryUpdates.push({
      ...data,
      recordedBy: userId,
      date: new Date(),
    });

    injury.progressPercentage = data.progressPercentage;
    injury.status =
      data.progressPercentage >= 90 ? "RETURN_REVIEW" : "RECOVERING";

    await injury.save();

    return injury;
  };

  static reviewReturn = async ({ injuryId, data, userId, role }) => {
    const injury = await this.findInjury(injuryId);

    await this.validateInjuryAccess({
      injury,
      userId,
      role,
    });

    if (injury.status !== "RETURN_REVIEW") {
      throw new ApiError(400, "Injury must be in RETURN_REVIEW status");
    }

    if (data.returnApproved) {
      injury.status = "RECOVERED";
      injury.progressPercentage = 100;
      injury.actualRecoveryDate = data.clearanceDate;
    } else {
      injury.status = "RECOVERING";
      injury.progressPercentage = Math.min(injury.progressPercentage, 95);
    }

    injury.returnApproved = data.returnApproved;
    injury.clearanceBy = userId;
    injury.clearanceProvider = data.clearanceProvider;
    injury.clearanceDate = data.clearanceDate;
    injury.clearanceNotes = data.clearanceNotes;

    injury.recoveryUpdates.push({
      progressPercentage: injury.progressPercentage,
      status: injury.status === "RECOVERED" ? "RECOVERED" : "RECOVERING",
      notes: data.clearanceNotes,
      recordedBy: userId,
      date: new Date(),
    });

    await injury.save();

    return injury;
  };

  static getPlayerInjuryHistory = async ({ playerId, userId, role }) => {
    if (role === "PLAYER" && playerId.toString() !== userId.toString()) {
      throw new ApiError(403, "You can only access your own injury history");
    }

    await this.validatePlayer(playerId);

    const injuries = await PlayerInjury.find({
      playerId,
      isDeleted: false,
    }).sort({ injuryDate: -1 });

    if (role === "COACH") {
      const accessibleTeams = await Team.find({
        coachId: userId,
        players: playerId,
        status: "ACTIVE",
        isDeleted: { $ne: true },
      }).select("_id");

      if (!accessibleTeams.length) {
        throw new ApiError(
          403,
          "You are not authorized to view this player's injury history",
        );
      }

      return injuries.filter((injury) =>
        accessibleTeams.some(
          (team) => injury.teamId?.toString() === team._id.toString(),
        ),
      );
    }

    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: userId,
        isDeleted: { $ne: true },
      }).select("_id");

      const academyIds = academies.map((academy) => academy._id.toString());

      return injuries.filter((injury) =>
        academyIds.includes(injury.academyId?.toString()),
      );
    }

    return injuries;
  };

  static deleteInjury = async ({ injuryId, userId, role }) => {
    const injury = await this.findInjury(injuryId);

    if (role !== "ADMIN") {
      if (injury.reportedBy.toString() !== userId.toString()) {
        throw new ApiError(
          403,
          "Only the injury reporter or Admin can delete this record",
        );
      }
    }

    injury.isDeleted = true;

    await injury.save();

    return injury;
  };
}

module.exports = PlayerInjuryService;
