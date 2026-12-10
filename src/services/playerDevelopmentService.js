const mongoose = require("mongoose");

const PlayerDevelopment = require("../models/playerDevelopment");
const User = require("../models/user");
const Academy = require("../models/academy");
const TrainingProgram = require("../models/trainingProgram");
const TrainingEnrollment = require("../models/trainingEnrollment");
const Team = require("../models/team");

const ApiError = require("../utils/apiError");

class PlayerDevelopmentService {
  static findDevelopment = async (developmentId) => {
    const development = await PlayerDevelopment.findOne({
      _id: developmentId,
      isDeleted: false,
    });

    if (!development) {
      throw new ApiError(404, "Development assessment not found");
    }

    return development;
  };

  static validatePlayer = async (playerId) => {
    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      isDeleted: false,
    });

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    return player;
  };

  static validateAcademy = async (academyId) => {
    if (!academyId) return null;

    const academy = await Academy.findOne({
      _id: academyId,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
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

  static validateProgram = async ({ programId, playerId }) => {
    if (!programId) return null;

    const program = await TrainingProgram.findOne({
      _id: programId,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    });

    if (!program) {
      throw new ApiError(404, "Approved training program not found");
    }

    if (playerId) {
      const enrollment = await TrainingEnrollment.findOne({
        programId,
        playerId,
        status: "APPROVED",
      });

      if (!enrollment) {
        throw new ApiError(
          403,
          "Player is not enrolled in this training program",
        );
      }
    }

    return program;
  };

  static validateTeam = async ({ teamId, playerId, coachId }) => {
    const team = await Team.findOne({
      _id: teamId,
      status: "ACTIVE",
      isDeleted: { $ne: true },
    });

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const playerInTeam = team.players.some(
      (id) => id.toString() === playerId.toString(),
    );

    if (!playerInTeam) {
      throw new ApiError(400, "Player does not belong to the selected team");
    }

    if (coachId && team.coachId?.toString() !== coachId.toString()) {
      throw new ApiError(403, "Coach is not assigned to this team");
    }

    return team;
  };

  static calculateOverallScore = ({
    technicalSkills,
    physicalFitness,
    tacticalAwareness,
    mentalStrength,
  }) => {
    const scores = [
      ...Object.values(technicalSkills),
      ...Object.values(physicalFitness),
      ...Object.values(tacticalAwareness),
      ...Object.values(mentalStrength),
    ];

    const total = scores.reduce((sum, score) => sum + score, 0);

    return Number((total / scores.length).toFixed(2));
  };

  static validateCoachPlayerAccess = async ({
    coachId,
    playerId,
    teamId,
    programId,
  }) => {
    let hasAccess = false;

    // Check coach assigned to player's team
    if (teamId) {
      const team = await Team.findOne({
        _id: teamId,
        coachId,
        players: playerId,
        isDeleted: false,
      });

      if (team) hasAccess = true;
    }

    if (!hasAccess && programId) {
      const program = await TrainingProgram.findOne({
        _id: programId,
        coachIds: coachId,
        status: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      });

      if (program) {
        const enrollment = await TrainingEnrollment.findOne({
          programId,
          playerId,
          status: "APPROVED",
        });

        if (enrollment) hasAccess = true;
      }
    }

    if (!hasAccess) {
      throw new ApiError(403, "Coach is not authorized to assess this player");
    }
  };

  static createDevelopment = async ({ data, userId, role }) => {
    const player = await this.validatePlayer(data.playerId);

    let academy = null;
    let program = null;

    if (data.academyId) {
      academy = await this.validateAcademy(data.academyId);
    }

    if (data.programId) {
      program = await this.validateProgram({
        programId: data.programId,
        playerId: data.playerId,
      });

      if (
        program &&
        data.academyId &&
        program.academyId.toString() !== data.academyId.toString()
      ) {
        throw new ApiError(
          400,
          "Training program does not belong to the selected academy",
        );
      }

      if (program && !data.academyId) {
        data.academyId = program.academyId;
        academy = await this.validateAcademy(program.academyId);
      }
    }

    if (data.teamId) {
      await this.validateTeam({
        teamId: data.teamId,
        playerId: data.playerId,
        coachId: role === "COACH" ? userId : null,
      });
    }

    if (role === "MANAGER") {
      if (!data.academyId) {
        throw new ApiError(
          400,
          "Academy ID is required for manager assessment",
        );
      }

      await this.validateManagerAccess({
        academyId: data.academyId,
        userId,
      });
    }

    if (role === "COACH") {
      await this.validateCoachPlayerAccess({
        coachId: userId,
        playerId: data.playerId,
        teamId: data.teamId,
        programId: data.programId,
      });
    }

    const overallScore = this.calculateOverallScore(data);

    const assessment = await PlayerDevelopment.create({
      ...data,
      coachId: role === "COACH" ? userId : data.coachId || userId,
      academyId: academy?._id || data.academyId || null,
      overallScore,
      assessedBy: userId,
    });

    return assessment;
  };

  static getAllDevelopment = async ({ filters, userId, role }) => {
    const { page = 1, limit = 10, fromDate, toDate, ...otherFilters } = filters;

    const query = {
      isDeleted: false,
    };

    if (otherFilters.playerId) {
      query.playerId = otherFilters.playerId;
    }

    if (otherFilters.coachId) {
      query.coachId = otherFilters.coachId;
    }

    if (otherFilters.academyId) {
      query.academyId = otherFilters.academyId;
    }

    if (otherFilters.programId) {
      query.programId = otherFilters.programId;
    }

    if (otherFilters.teamId) {
      query.teamId = otherFilters.teamId;
    }

    if (otherFilters.sport) {
      query.sport = otherFilters.sport;
    }

    if (fromDate || toDate) {
      query.assessmentDate = {};

      if (fromDate) {
        query.assessmentDate.$gte = new Date(fromDate);
      }

      if (toDate) {
        query.assessmentDate.$lte = new Date(toDate);
      }
    }

    if (role === "PLAYER") {
      query.playerId = userId;
    }

    if (role === "COACH") {
      query.coachId = userId;
    }

    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: userId,
        isDeleted: false,
      }).select("_id");

      query.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    const skip = (page - 1) * limit;

    const [assessments, total] = await Promise.all([
      PlayerDevelopment.find(query)
        .sort({ assessmentDate: -1 })
        .skip(skip)
        .limit(limit),

      PlayerDevelopment.countDocuments(query),
    ]);

    return {
      assessments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getDevelopmentById = async ({ developmentId, userId, role }) => {
    const assessment = await this.findDevelopment(developmentId);

    if (role === "PLAYER") {
      if (assessment.playerId.toString() !== userId.toString()) {
        throw new ApiError(403, "You can only access your own assessments");
      }
    }

    if (role === "COACH") {
      if (assessment.coachId.toString() !== userId.toString()) {
        throw new ApiError(
          403,
          "You can only access assessments performed by you",
        );
      }
    }

    if (role === "MANAGER") {
      await this.validateManagerAccess({
        academyId: assessment.academyId,
        userId,
      });
    }

    return assessment;
  };

  static updateDevelopment = async ({ developmentId, data, userId, role }) => {
    const assessment = await this.findDevelopment(developmentId);

    if (
      role !== "ADMIN" &&
      assessment.assessedBy.toString() !== userId.toString()
    ) {
      throw new ApiError(
        403,
        "Only the assessment creator or Admin can update this assessment",
      );
    }

    const updatedData = {
      ...assessment.toObject(),
      ...data,
    };

    updatedData.technicalSkills = {
      ...assessment.technicalSkills.toObject(),
      ...(data.technicalSkills || {}),
    };

    updatedData.physicalFitness = {
      ...assessment.physicalFitness.toObject(),
      ...(data.physicalFitness || {}),
    };

    updatedData.tacticalAwareness = {
      ...assessment.tacticalAwareness.toObject(),
      ...(data.tacticalAwareness || {}),
    };

    updatedData.mentalStrength = {
      ...assessment.mentalStrength.toObject(),
      ...(data.mentalStrength || {}),
    };

    assessment.set(data);

    assessment.overallScore = this.calculateOverallScore({
      technicalSkills: updatedData.technicalSkills,
      physicalFitness: updatedData.physicalFitness,
      tacticalAwareness: updatedData.tacticalAwareness,
      mentalStrength: updatedData.mentalStrength,
    });

    await assessment.save();

    return assessment;
  };

  static getPlayerDevelopmentHistory = async ({ playerId, userId, role }) => {
    if (role === "PLAYER" && playerId.toString() !== userId.toString()) {
      throw new ApiError(
        403,
        "Players can only view their own development history",
      );
    }

    await this.validatePlayer(playerId);

    const history = await PlayerDevelopment.find({
      playerId,
      isDeleted: false,
    }).sort({ assessmentDate: 1 });

    if (role === "COACH") {
      const coachAssessment = history.filter(
        (item) => item.coachId.toString() === userId.toString(),
      );

      return coachAssessment;
    }

    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: userId,
        isDeleted: false,
      }).select("_id");

      const academyIds = academies.map((academy) => academy._id.toString());

      return history.filter((item) =>
        academyIds.includes(item.academyId?.toString()),
      );
    }

    return history;
  };

  static compareDevelopment = async ({ playerId, userId, role }) => {
    const history = await this.getPlayerDevelopmentHistory({
      playerId,
      userId,
      role,
    });

    if (history.length < 2) {
      throw new ApiError(
        400,
        "At least two assessments are required for comparison",
      );
    }

    const previous = history[history.length - 2];
    const latest = history[history.length - 1];

    const scoreDifference = Number(
      (latest.overallScore - previous.overallScore).toFixed(2),
    );

    const compareCategory = (previousData, latestData) => {
      const result = {};

      for (const key of Object.keys(latestData.toObject())) {
        const oldScore = previousData[key];
        const newScore = latestData[key];

        result[key] = {
          previous: oldScore,
          current: newScore,
          improvement: newScore - oldScore,
        };
      }

      return result;
    };

    return {
      playerId,
      previousAssessment: previous,
      latestAssessment: latest,
      overallComparison: {
        previousScore: previous.overallScore,
        currentScore: latest.overallScore,
        difference: scoreDifference,
        trend:
          scoreDifference > 0
            ? "IMPROVED"
            : scoreDifference < 0
              ? "DECLINED"
              : "UNCHANGED",
      },
      categoryComparison: {
        technicalSkills: compareCategory(
          previous.technicalSkills,
          latest.technicalSkills,
        ),
        physicalFitness: compareCategory(
          previous.physicalFitness,
          latest.physicalFitness,
        ),
        tacticalAwareness: compareCategory(
          previous.tacticalAwareness,
          latest.tacticalAwareness,
        ),
        mentalStrength: compareCategory(
          previous.mentalStrength,
          latest.mentalStrength,
        ),
      },
    };
  };

  static deleteDevelopment = async ({ developmentId, userId, role }) => {
    const assessment = await this.findDevelopment(developmentId);

    if (
      role !== "ADMIN" &&
      assessment.assessedBy.toString() !== userId.toString()
    ) {
      throw new ApiError(
        403,
        "Only the assessment creator or Admin can delete this assessment",
      );
    }

    assessment.isDeleted = true;

    await assessment.save();

    return assessment;
  };
}

module.exports = PlayerDevelopmentService;
