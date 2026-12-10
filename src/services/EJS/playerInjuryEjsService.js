const mongoose = require("mongoose");

const PlayerInjury = require("../../models/playerInjury");
const User = require("../../models/user");
const Team = require("../../models/team");
const Academy = require("../../models/academy");
const PlayerInjuryService = require("../playerInjuryService");

class PlayerInjuryEjsService {
  static getRole = (user) => user.role || user.roleName;

  static getUserId = (user) => user._id || user.id;

  static toObjectId = (id) => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
    return new mongoose.Types.ObjectId(id);
  };

  static getFormData = async (user) => {
    const role = this.getRole(user);
    const userId = this.toObjectId(this.getUserId(user));

    let teamMatch = {
      status: "ACTIVE",
      isDeleted: { $ne: true },
    };

    let academyMatch = {
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    };

    if (role === "COACH") {
      teamMatch.coachId = userId;
    }

    if (role === "MANAGER") {
      academyMatch.managerId = userId;
    }

    const [teams, academies] = await Promise.all([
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
      Academy.find(academyMatch).select("_id name").lean(),
    ]);

    let playerIds = [];

    if (role === "ADMIN") {
      const players = await User.find({
        role: "PLAYER",
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      })
        .select("_id")
        .lean();

      playerIds = players.map((player) => player._id);
    } else if (role === "COACH") {
      playerIds = [
        ...new Set(
          teams.flatMap((team) =>
            (team.players || []).map((player) => player._id.toString()),
          ),
        ),
      ].map((id) => this.toObjectId(id));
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

      playerIds = managerTeams.map((item) => item._id);
    }

    const players = playerIds.length
      ? await User.find({
          _id: { $in: playerIds },
          role: "PLAYER",
          accountStatus: "ACTIVE",
          approvalStatus: "APPROVED",
          isDeleted: false,
        })
          .select("name email sports")
          .sort({ name: 1 })
          .lean()
      : [];

    return { players, teams, academies };
  };

  static getList = async (user, query = {}) => {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));

    const filters = {
      page,
      limit,
      sport: query.sport || "",
      status: query.status || "",
      severity: query.severity || "",
      playerId: query.playerId || "",
      fromDate: query.fromDate || "",
      toDate: query.toDate || "",
    };

    const result = await PlayerInjuryService.getAllInjuries({
      filters,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const rawInjuries = result.injuries || result.data || [];
    const injuryIds = rawInjuries.map((item) => item._id);

    const injuries = injuryIds.length
      ? await PlayerInjury.aggregate([
          {
            $match: {
              _id: { $in: injuryIds },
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
              localField: "reportedBy",
              foreignField: "_id",
              as: "reporter",
            },
          },
          {
            $project: {
              playerId: 1,
              sport: 1,
              injuryType: 1,
              bodyPart: 1,
              severity: 1,
              injuryDate: 1,
              expectedRecoveryDate: 1,
              status: 1,
              progressPercentage: 1,
              createdAt: 1,
              player: { $arrayElemAt: ["$player", 0] },
              reporter: { $arrayElemAt: ["$reporter", 0] },
            },
          },
          { $sort: { injuryDate: -1, createdAt: -1 } },
        ])
      : [];

    const total = result.total ?? result.pagination?.total ?? injuries.length;

    return {
      injuries,
      filters,
      role: this.getRole(user),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getDetails = async (user, injuryId) => {
    const injury = await PlayerInjuryService.getInjuryById({
      injuryId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    const [result] = await PlayerInjury.aggregate([
      {
        $match: {
          _id: injury._id,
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
          localField: "reportedBy",
          foreignField: "_id",
          as: "reporter",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "clearanceBy",
          foreignField: "_id",
          as: "clearanceUser",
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
          from: "academies",
          localField: "academyId",
          foreignField: "_id",
          as: "academy",
        },
      },
      {
        $project: {
          playerId: 1,
          teamId: 1,
          academyId: 1,
          sport: 1,
          injuryType: 1,
          bodyPart: 1,
          severity: 1,
          description: 1,
          injuryDate: 1,
          expectedRecoveryDate: 1,
          actualRecoveryDate: 1,
          status: 1,
          progressPercentage: 1,
          treatmentPlan: 1,
          medicalNotes: 1,
          recoveryUpdates: 1,
          reportedBy: 1,
          clearanceRequired: 1,
          returnApproved: 1,
          clearanceProvider: 1,
          clearanceDate: 1,
          clearanceNotes: 1,
          createdAt: 1,
          updatedAt: 1,
          player: { $arrayElemAt: ["$player", 0] },
          reporter: { $arrayElemAt: ["$reporter", 0] },
          clearanceUser: { $arrayElemAt: ["$clearanceUser", 0] },
          team: { $arrayElemAt: ["$team", 0] },
          academy: { $arrayElemAt: ["$academy", 0] },
        },
      },
    ]);

    if (!result) {
      throw new Error("Injury details could not be loaded.");
    }

    return result;
  };

  static create = async (user, body) => {
    const data = {
      ...body,
      playerId: body.playerId,
      teamId: body.teamId || null,
      academyId: body.academyId || null,
      sport: String(body.sport || "").toUpperCase(),
      injuryDate: body.injuryDate || new Date(),
      expectedRecoveryDate: body.expectedRecoveryDate || null,
      clearanceRequired:
        body.clearanceRequired === "true" || body.clearanceRequired === true,
    };

    return PlayerInjuryService.createInjury({
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static getEditData = async (user, injuryId) => {
    const injury = await PlayerInjuryService.getInjuryById({
      injuryId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });

    if (["RECOVERED", "CANCELLED"].includes(injury.status)) {
      throw new Error("This injury record can no longer be edited.");
    }

    return injury;
  };

  static update = async (user, injuryId, body) => {
    const data = {
      sport: body.sport ? body.sport.toUpperCase() : undefined,
      injuryType: body.injuryType,
      bodyPart: body.bodyPart,
      severity: body.severity,
      description: body.description,
      injuryDate: body.injuryDate,
      expectedRecoveryDate: body.expectedRecoveryDate || null,
      treatmentPlan: body.treatmentPlan,
      medicalNotes: body.medicalNotes,
      status: body.status,
      clearanceRequired:
        body.clearanceRequired === "true" || body.clearanceRequired === true,
    };

    Object.keys(data).forEach((key) => {
      if (data[key] === undefined) delete data[key];
    });

    return PlayerInjuryService.updateInjury({
      injuryId,
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static addRecoveryUpdate = async (user, injuryId, body) => {
    const data = {
      date: body.date || new Date(),
      progressPercentage: Number(body.progressPercentage),
      status: body.status,
      notes: body.notes || "",
    };

    if (data.status === "RECOVERED") {
      throw new Error(
        "Recovery updates cannot mark an injury as recovered. Use the Admin review process.",
      );
    }

    return PlayerInjuryService.addRecoveryUpdate({
      injuryId,
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static reviewReturn = async (user, injuryId, body) => {
    const data = {
      returnApproved:
        body.returnApproved === "true" || body.returnApproved === true,
      clearanceProvider: body.clearanceProvider,
      clearanceDate: body.clearanceDate,
      clearanceNotes: body.clearanceNotes,
    };

    return PlayerInjuryService.reviewReturn({
      injuryId,
      data,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };

  static delete = async (user, injuryId) => {
    return PlayerInjuryService.deleteInjury({
      injuryId,
      userId: this.getUserId(user),
      role: this.getRole(user),
    });
  };
}

module.exports = PlayerInjuryEjsService;
