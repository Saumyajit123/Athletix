const mongoose = require("mongoose");

const ScoutingReport = require("../models/scoutingReport");
const User = require("../models/user");
const ApiError = require("../utils/apiError");

class ScoutingService {
  static findPlayer = async (playerId) => {
    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      isDeleted: false,
    }).lean();

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    return player;
  };

  static discoverPlayers = async ({ sport, search, page = 1, limit = 10 }) => {
    const filter = {
      role: "PLAYER",
      isDeleted: false,
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
    };

    if (sport) {
      filter.sports = sport.toUpperCase();
    }

    if (search) {
      filter.name = {
        $regex: search,
        $options: "i",
      };
    }

    const skip = (page - 1) * limit;

    const [players, total] = await Promise.all([
      User.find(filter)
        .select("-password -passwordHash")
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    return {
      players,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static createScoutingReport = async (data, user) => {
    const player = await this.findPlayer(data.playerId);

    if (data.sport && !player.sports?.includes(data.sport.toUpperCase())) {
      throw new ApiError(400, "Player does not participate in this sport");
    }

    const sport = data.sport.toUpperCase();

    const overallRating = Number(
      ((data.currentAbility + data.potentialAbility) / 2).toFixed(2),
    );

    const report = await ScoutingReport.create({
      ...data,
      sport,
      scoutId: user._id,
      overallRating,
    });

    return report;
  };

  static getAllScoutingReports = async ({
    page = 1,
    limit = 10,
    sport,
    recruitmentStatus,
    recommendation,
    playerId,
  }) => {
    const filter = { isDeleted: false };

    if (sport) filter.sport = sport.toUpperCase();

    if (recruitmentStatus) {
      filter.recruitmentStatus = recruitmentStatus;
    }

    if (recommendation) filter.recommendation = recommendation;

    if (playerId) filter.playerId = playerId;

    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      ScoutingReport.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      ScoutingReport.countDocuments(filter),
    ]);

    return {
      reports,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getScoutingReportById = async (reportId) => {
    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      throw new ApiError(400, "Invalid scouting report ID");
    }

    const report = await ScoutingReport.findOne({
      _id: reportId,
      isDeleted: false,
    }).lean();

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    return report;
  };

  static updateScoutingReport = async (reportId, data) => {
    const report = await ScoutingReport.findOne({
      _id: reportId,
      isDeleted: false,
    });

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    if (data.currentAbility !== undefined) {
      report.currentAbility = data.currentAbility;
    }

    if (data.potentialAbility !== undefined) {
      report.potentialAbility = data.potentialAbility;
    }

    if (
      data.currentAbility !== undefined ||
      data.potentialAbility !== undefined
    ) {
      report.overallRating = Number(
        ((report.currentAbility + report.potentialAbility) / 2).toFixed(2),
      );
    }

    const fields = [
      "position",
      "strengths",
      "weaknesses",
      "tacticalAssessment",
      "physicalAssessment",
      "mentalAssessment",
      "recommendation",
      "recruitmentStatus",
      "notes",
      "nextAction",
      "nextReviewDate",
      "teamId",
      "academyId",
    ];

    fields.forEach((field) => {
      if (data[field] !== undefined) {
        report[field] = data[field];
      }
    });

    await report.save();

    return report;
  };

  static updateRecruitmentStatus = async (
    reportId,
    recruitmentStatus,
    notes,
  ) => {
    const report = await ScoutingReport.findOne({
      _id: reportId,
      isDeleted: false,
    });

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    report.recruitmentStatus = recruitmentStatus;

    if (notes !== undefined) {
      report.notes = notes;
    }

    await report.save();

    return report;
  };

  static getPlayerScoutingHistory = async (playerId) => {
    await this.findPlayer(playerId);

    return ScoutingReport.find({
      playerId,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .lean();
  };

  static deleteScoutingReport = async (reportId) => {
    const report = await ScoutingReport.findOne({
      _id: reportId,
      isDeleted: false,
    });

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    report.isDeleted = true;

    await report.save();

    return report;
  };
}

module.exports = ScoutingService;
