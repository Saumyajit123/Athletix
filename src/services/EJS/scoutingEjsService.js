const mongoose = require("mongoose");
const ScoutingReport = require("../../models/scoutingReport");
const User = require("../../models/user");
const ApiError = require("../../utils/apiError");

class ScoutingEjsService {
  static objectId(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, "Invalid ID");
    }

    return new mongoose.Types.ObjectId(id);
  }

  static async getPlayers({ sport, search, page = 1, limit = 10 } = {}) {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {
      role: "PLAYER",
      isDeleted: false,
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
    };

    if (sport) filter.sports = String(sport).toUpperCase();

    if (search) {
      filter.name = {
        $regex: String(search)
          .trim()
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const [players, total] = await Promise.all([
      User.find(filter)
        .select("_id name email sports profileImage")
        .sort({ name: 1 })
        .skip((page - 1) * limit)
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
  }

  static async getReports({
    page = 1,
    limit = 10,
    sport,
    recruitmentStatus,
    recommendation,
    playerId,
  } = {}) {
    page = Math.max(1, Number(page) || 1);
    limit = Math.min(50, Math.max(1, Number(limit) || 10));

    const match = { isDeleted: false };

    if (sport) match.sport = String(sport).toUpperCase();
    if (recruitmentStatus) match.recruitmentStatus = recruitmentStatus;
    if (recommendation) match.recommendation = recommendation;
    if (playerId && mongoose.Types.ObjectId.isValid(playerId)) {
      match.playerId = this.objectId(playerId);
    }

    const [reports, total] = await Promise.all([
      ScoutingReport.aggregate([
        { $match: match },
        { $sort: { createdAt: -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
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
            localField: "scoutId",
            foreignField: "_id",
            as: "scout",
          },
        },
        {
          $unwind: {
            path: "$player",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: "$scout",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            "player.password": 0,
            "player.passwordHash": 0,
            "scout.password": 0,
            "scout.passwordHash": 0,
          },
        },
      ]),
      ScoutingReport.countDocuments(match),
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
  }

  static async getReport(reportId) {
    const id = this.objectId(reportId);

    const reports = await ScoutingReport.aggregate([
      {
        $match: {
          _id: id,
          isDeleted: false,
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
        $lookup: {
          from: "users",
          localField: "scoutId",
          foreignField: "_id",
          as: "scout",
        },
      },
      {
        $unwind: {
          path: "$player",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: "$scout",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          "player.password": 0,
          "player.passwordHash": 0,
          "scout.password": 0,
          "scout.passwordHash": 0,
        },
      },
      { $limit: 1 },
    ]);

    if (!reports.length) {
      throw new ApiError(404, "Scouting report not found");
    }

    return reports[0];
  }

  static async getPlayerHistory(playerId) {
    const id = this.objectId(playerId);

    const player = await User.findOne({
      _id: id,
      role: "PLAYER",
      isDeleted: false,
    })
      .select("_id name email sports")
      .lean();

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    const reports = await ScoutingReport.aggregate([
      {
        $match: {
          playerId: id,
          isDeleted: false,
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "users",
          localField: "scoutId",
          foreignField: "_id",
          as: "scout",
        },
      },
      {
        $unwind: {
          path: "$scout",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          "scout.password": 0,
          "scout.passwordHash": 0,
        },
      },
    ]);

    return { player, reports };
  }

  static parseList(value) {
    if (Array.isArray(value)) {
      return value.map((item) => String(item).trim()).filter(Boolean);
    }

    if (!value) return [];

    return String(value)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  static async createReport(data, user) {
    const playerId = this.objectId(data.playerId);

    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      isDeleted: false,
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
    })
      .select("_id sports")
      .lean();

    if (!player) {
      throw new ApiError(404, "Player not found or unavailable");
    }

    const sport = String(data.sport || "").toUpperCase();

    if (!sport || !player.sports?.includes(sport)) {
      throw new ApiError(400, "Player does not participate in this sport");
    }

    const currentAbility = Number(data.currentAbility);
    const potentialAbility = Number(data.potentialAbility);

    if (
      !Number.isFinite(currentAbility) ||
      !Number.isFinite(potentialAbility) ||
      currentAbility < 1 ||
      currentAbility > 10 ||
      potentialAbility < 1 ||
      potentialAbility > 10
    ) {
      throw new ApiError(400, "Ability ratings must be between 1 and 10");
    }

    const recommendations = [
      "HIGHLY_RECOMMENDED",
      "RECOMMENDED",
      "NEEDS_IMPROVEMENT",
      "NOT_RECOMMENDED",
    ];

    if (!recommendations.includes(data.recommendation)) {
      throw new ApiError(400, "Select a valid recommendation");
    }

    return ScoutingReport.create({
      playerId,
      scoutId: user._id,
      sport,
      position: data.position || "",
      currentAbility,
      potentialAbility,
      overallRating: Number(
        ((currentAbility + potentialAbility) / 2).toFixed(2),
      ),
      strengths: this.parseList(data.strengths),
      weaknesses: this.parseList(data.weaknesses),
      tacticalAssessment: data.tacticalAssessment || "",
      physicalAssessment: data.physicalAssessment || "",
      mentalAssessment: data.mentalAssessment || "",
      recommendation: data.recommendation,
      recruitmentStatus: data.recruitmentStatus || "IDENTIFIED",
      notes: data.notes || "",
      nextAction: data.nextAction || "",
      nextReviewDate: data.nextReviewDate || null,
    });
  }

  static async updateReport(reportId, data) {
    const report = await ScoutingReport.findOne({
      _id: this.objectId(reportId),
      isDeleted: false,
    });

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    if (data.currentAbility !== undefined) {
      report.currentAbility = Number(data.currentAbility);
    }

    if (data.potentialAbility !== undefined) {
      report.potentialAbility = Number(data.potentialAbility);
    }

    if (
      report.currentAbility < 1 ||
      report.currentAbility > 10 ||
      report.potentialAbility < 1 ||
      report.potentialAbility > 10
    ) {
      throw new ApiError(400, "Ability ratings must be between 1 and 10");
    }

    report.overallRating = Number(
      ((report.currentAbility + report.potentialAbility) / 2).toFixed(2),
    );

    const fields = [
      "position",
      "tacticalAssessment",
      "physicalAssessment",
      "mentalAssessment",
      "recommendation",
      "recruitmentStatus",
      "notes",
      "nextAction",
      "nextReviewDate",
    ];

    fields.forEach((field) => {
      if (data[field] !== undefined) {
        report[field] = data[field] || (field === "nextReviewDate" ? null : "");
      }
    });

    if (data.strengths !== undefined) {
      report.strengths = this.parseList(data.strengths);
    }

    if (data.weaknesses !== undefined) {
      report.weaknesses = this.parseList(data.weaknesses);
    }

    await report.save();
    return report;
  }

  static async updateRecruitmentStatus(reportId, data) {
    const report = await ScoutingReport.findOne({
      _id: this.objectId(reportId),
      isDeleted: false,
    });

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    const allowed = [
      "IDENTIFIED",
      "UNDER_REVIEW",
      "SHORTLISTED",
      "CONTACTED",
      "TRIAL_INVITED",
      "SIGNED",
      "REJECTED",
      "ARCHIVED",
    ];

    if (!allowed.includes(data.recruitmentStatus)) {
      throw new ApiError(400, "Invalid recruitment status");
    }

    report.recruitmentStatus = data.recruitmentStatus;

    if (data.notes !== undefined) {
      report.notes = data.notes;
    }

    await report.save();
    return report;
  }

  static async deleteReport(reportId) {
    const report = await ScoutingReport.findOne({
      _id: this.objectId(reportId),
      isDeleted: false,
    });

    if (!report) {
      throw new ApiError(404, "Scouting report not found");
    }

    report.isDeleted = true;
    await report.save();

    return report;
  }
}

module.exports = ScoutingEjsService;
