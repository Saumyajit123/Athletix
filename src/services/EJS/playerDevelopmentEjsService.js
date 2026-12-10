const mongoose = require("mongoose");

const PlayerDevelopment = require("../../models/playerDevelopment");
const User = require("../../models/user");
const Academy = require("../../models/academy");
const Team = require("../../models/team");
const TrainingProgram = require("../../models/trainingProgram");
const PlayerDevelopmentService = require("../playerDevelopmentService");

class PlayerDevelopmentEjsService {
  static getRole = (user) => user.role || user.roleName;

  static getUserId = (user) => user._id || user.id;

  static toObjectId = (id) => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
    return new mongoose.Types.ObjectId(id);
  };

  static getFormData = async (user) => {
    const role = this.getRole(user);
    const userId = this.toObjectId(this.getUserId(user));

    let teamMatch = { status: "ACTIVE", isDeleted: { $ne: true } };
    let programMatch = {
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    };
    let academyMatch = {
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    };

    if (role === "COACH") {
      teamMatch.coachId = userId;
      programMatch.coachIds = userId;
    } else if (role === "MANAGER") {
      academyMatch.managerId = userId;
    }

    const [teams, programs, academies] = await Promise.all([
      Team.aggregate([
        { $match: teamMatch },
        {
          $lookup: {
            from: "users",
            localField: "players",
            foreignField: "_id",
            as: "players",
          },
        },
        {
          $project: {
            name: 1,
            sport: 1,
            academyId: 1,
            players: {
              $filter: {
                input: "$players",
                as: "player",
                cond: {
                  $and: [
                    { $eq: ["$$player.role", "PLAYER"] },
                    { $eq: ["$$player.accountStatus", "ACTIVE"] },
                    { $eq: ["$$player.approvalStatus", "APPROVED"] },
                    { $eq: ["$$player.isDeleted", false] },
                  ],
                },
              },
            },
          },
        },
      ]),
      TrainingProgram.aggregate([
        { $match: programMatch },
        {
          $project: {
            name: 1,
            sport: 1,
            academyId: 1,
            coachIds: 1,
          },
        },
      ]),
      Academy.find(academyMatch).select("_id name").lean(),
    ]);

    let playerIds = [];

    if (role === "COACH") {
      playerIds = [
        ...new Set(
          teams.flatMap((team) =>
            (team.players || []).map((player) => player._id.toString()),
          ),
        ),
      ];
    } else if (role === "MANAGER") {
      const academyIds = academies.map((academy) => academy._id);
      const managerTeams = await Team.aggregate([
        {
          $match: {
            academyId: { $in: academyIds },
            status: "ACTIVE",
            isDeleted: { $ne: true },
          },
        },
        { $unwind: "$players" },
        { $group: { _id: "$players" } },
      ]);
      playerIds = managerTeams.map((item) => item._id.toString());
    } else if (role === "ADMIN") {
      const allPlayers = await User.find({
        role: "PLAYER",
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      })
        .select("_id")
        .lean();
      playerIds = allPlayers.map((player) => player._id.toString());
    }

    const players = playerIds.length
      ? await User.find({
          _id: { $in: playerIds.map((id) => this.toObjectId(id)) },
          role: "PLAYER",
          accountStatus: "ACTIVE",
          approvalStatus: "APPROVED",
          isDeleted: false,
        })
          .select("name email sports")
          .sort({ name: 1 })
          .lean()
      : [];

    return { players, teams, programs, academies };
  };

  static getList = async (user, query = {}) => {
    const role = this.getRole(user);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));

    const filters = {
      page,
      limit,
      sport: query.sport || "",
      playerId: query.playerId || "",
      fromDate: query.fromDate || "",
      toDate: query.toDate || "",
    };

    const match = { isDeleted: false };

    if (filters.sport) match.sport = filters.sport.toUpperCase();
    if (filters.playerId && mongoose.Types.ObjectId.isValid(filters.playerId)) {
      match.playerId = this.toObjectId(filters.playerId);
    }
    if (filters.fromDate || filters.toDate) {
      match.assessmentDate = {};
      if (filters.fromDate)
        match.assessmentDate.$gte = new Date(filters.fromDate);
      if (filters.toDate) {
        const end = new Date(filters.toDate);
        end.setDate(end.getDate() + 1);
        match.assessmentDate.$lt = end;
      }
    }

    if (role === "PLAYER")
      match.playerId = this.toObjectId(this.getUserId(user));
    if (role === "COACH") match.coachId = this.toObjectId(this.getUserId(user));

    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: this.getUserId(user),
        isDeleted: false,
      })
        .select("_id")
        .lean();
      match.academyId = { $in: academies.map((academy) => academy._id) };
    }

    const [result] = await PlayerDevelopment.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "users",
          localField: "playerId",
          foreignField: "_id",
          as: "player",
        },
      },
      { $unwind: { path: "$player", preserveNullAndEmptyArrays: true } },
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
        $lookup: {
          from: "academies",
          localField: "academyId",
          foreignField: "_id",
          as: "academy",
        },
      },
      { $unwind: { path: "$academy", preserveNullAndEmptyArrays: true } },
      { $sort: { assessmentDate: -1, createdAt: -1 } },
      {
        $facet: {
          assessments: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $project: {
                playerId: {
                  _id: "$player._id",
                  name: "$player.name",
                  email: "$player.email",
                },
                coachId: {
                  _id: "$coach._id",
                  name: "$coach.name",
                },
                academy: "$academy.name",
                sport: 1,
                assessmentDate: 1,
                overallScore: 1,
                technicalSkills: 1,
                physicalFitness: 1,
                tacticalAwareness: 1,
                mentalStrength: 1,
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    ]);

    const total = result?.total?.[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      assessments: result?.assessments || [],
      pagination: { page, limit, total, totalPages },
      filters,
      role,
    };
  };

  static getDetails = async (user, developmentId) => {
    const assessment = await PlayerDevelopmentService.getDevelopmentById({
      developmentId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const [result] = await PlayerDevelopment.aggregate([
      { $match: { _id: assessment._id, isDeleted: false } },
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
          from: "users",
          localField: "assessedBy",
          foreignField: "_id",
          as: "assessor",
        },
      },
      {
        $lookup: {
          from: "academies",
          localField: "academyId",
          foreignField: "_id",
          as: "academy",
        },
      },
      {
        $lookup: {
          from: "trainingprograms",
          localField: "programId",
          foreignField: "_id",
          as: "program",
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
        $project: {
          playerId: 1,
          coachId: 1,
          sport: 1,
          assessmentDate: 1,
          technicalSkills: 1,
          physicalFitness: 1,
          tacticalAwareness: 1,
          mentalStrength: 1,
          overallScore: 1,
          strengths: 1,
          weaknesses: 1,
          developmentGoals: 1,
          coachRemarks: 1,
          recommendations: 1,
          createdAt: 1,
          updatedAt: 1,
          player: { $arrayElemAt: ["$player", 0] },
          coach: { $arrayElemAt: ["$coach", 0] },
          assessor: { $arrayElemAt: ["$assessor", 0] },
          academy: { $arrayElemAt: ["$academy", 0] },
          program: { $arrayElemAt: ["$program", 0] },
          team: { $arrayElemAt: ["$team", 0] },
        },
      },
    ]);

    if (!result) throw new Error("Assessment details could not be loaded");
    return result;
  };

  static create = async (user, body) => {
    const data = {
      ...body,
      playerId: body.playerId,
      academyId: body.academyId || null,
      programId: body.programId || null,
      teamId: body.teamId || null,
      assessmentDate: body.assessmentDate || new Date(),
      technicalSkills: {
        passing: Number(body.technicalSkills?.passing),
        shooting: Number(body.technicalSkills?.shooting),
        dribbling: Number(body.technicalSkills?.dribbling),
        ballControl: Number(body.technicalSkills?.ballControl),
      },
      physicalFitness: {
        speed: Number(body.physicalFitness?.speed),
        stamina: Number(body.physicalFitness?.stamina),
        strength: Number(body.physicalFitness?.strength),
        agility: Number(body.physicalFitness?.agility),
      },
      tacticalAwareness: {
        positioning: Number(body.tacticalAwareness?.positioning),
        decisionMaking: Number(body.tacticalAwareness?.decisionMaking),
        gameAwareness: Number(body.tacticalAwareness?.gameAwareness),
      },
      mentalStrength: {
        focus: Number(body.mentalStrength?.focus),
        confidence: Number(body.mentalStrength?.confidence),
        discipline: Number(body.mentalStrength?.discipline),
        teamwork: Number(body.mentalStrength?.teamwork),
      },
      strengths: this.toArray(body.strengths),
      weaknesses: this.toArray(body.weaknesses),
      developmentGoals: this.toArray(body.developmentGoals),
      recommendations: this.toArray(body.recommendations),
      coachRemarks: body.coachRemarks || "",
    };

    return PlayerDevelopmentService.createDevelopment({
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static toArray = (value) => {
    if (!value) return [];

    const values = Array.isArray(value) ? value : [value];

    return values
      .flatMap((item) => String(item).split(/\r?\n|,/))
      .map((item) => item.trim())
      .filter(Boolean);
  };

  static update = async (user, developmentId, body) => {
    const data = {
      assessmentDate: body.assessmentDate,
      technicalSkills: this.numericObject(body.technicalSkills, [
        "passing",
        "shooting",
        "dribbling",
        "ballControl",
      ]),
      physicalFitness: this.numericObject(body.physicalFitness, [
        "speed",
        "stamina",
        "strength",
        "agility",
      ]),
      tacticalAwareness: this.numericObject(body.tacticalAwareness, [
        "positioning",
        "decisionMaking",
        "gameAwareness",
      ]),
      mentalStrength: this.numericObject(body.mentalStrength, [
        "focus",
        "confidence",
        "discipline",
        "teamwork",
      ]),
      strengths: this.toArray(body.strengths),
      weaknesses: this.toArray(body.weaknesses),
      developmentGoals: this.toArray(body.developmentGoals),
      recommendations: this.toArray(body.recommendations),
      coachRemarks: body.coachRemarks || "",
    };

    Object.keys(data).forEach((key) => {
      if (data[key] === undefined) delete data[key];
    });

    return PlayerDevelopmentService.updateDevelopment({
      developmentId,
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static numericObject = (source, keys) => {
    if (!source) return undefined;
    return Object.fromEntries(
      keys
        .filter((key) => source[key] !== undefined && source[key] !== "")
        .map((key) => [key, Number(source[key])]),
    );
  };

  static getHistory = async (user, playerId) => {
    const history = await PlayerDevelopmentService.getPlayerDevelopmentHistory({
      playerId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const ids = history.map((item) => item._id);
    return PlayerDevelopment.aggregate([
      { $match: { _id: { $in: ids } } },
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
          sport: 1,
          assessmentDate: 1,
          overallScore: 1,
          technicalSkills: 1,
          physicalFitness: 1,
          tacticalAwareness: 1,
          mentalStrength: 1,
          coach: "$coach.name",
        },
      },
      { $sort: { assessmentDate: 1 } },
    ]);
  };

  static getPlayerSummary = async (playerId) => {
    const [player] = await User.aggregate([
      {
        $match: {
          _id: this.toObjectId(playerId),
          role: "PLAYER",
        },
      },
      {
        $project: {
          name: 1,
          email: 1,
        },
      },
    ]);

    return player || null;
  };

  static getComparison = async (user, playerId) => {
    const comparison = await PlayerDevelopmentService.compareDevelopment({
      playerId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const [player] = await User.aggregate([
      { $match: { _id: this.toObjectId(playerId) } },
      { $project: { name: 1, email: 1 } },
    ]);

    return { ...comparison, player };
  };

  static getEditData = async (user, developmentId) => {
    const assessment = await PlayerDevelopmentService.getDevelopmentById({
      developmentId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    if (
      this.getRole(user) !== "ADMIN" &&
      assessment.assessedBy.toString() !== this.getUserId(user).toString()
    ) {
      const error = new Error(
        "Only the assessment creator or Admin can edit this assessment",
      );
      error.statusCode = 403;
      throw error;
    }

    return assessment;
  };

  static delete = async (user, developmentId) => {
    return PlayerDevelopmentService.deleteDevelopment({
      developmentId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };
}

module.exports = PlayerDevelopmentEjsService;
