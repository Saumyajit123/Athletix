const TournamentRegistration = require("../models/tournamentRegistration");
const Tournament = require("../models/tournament");
const User = require("../models/user");
const ApiError = require("../utils/apiError");
const mongoose = require("mongoose");

class TournamentRegService {
  static async registerPlayer({ tournamentId, playerId }) {
    const [tournament, player] = await Promise.all([
      Tournament.findOne({
        _id: tournamentId,
        status: "APPROVED",
      }),

      User.findOne({
        _id: playerId,
        role: "PLAYER",
        approvalStatus: "APPROVED",
        accountStatus: "ACTIVE",
        isDeleted: false,
      }),
    ]);

    if (!tournament) {
      throw new ApiError(404, "Approved tournament not found");
    }

    if (!player) {
      throw new ApiError(403, "Only approved and active players can register");
    }

    if (tournament.registrationDeadline <= new Date()) {
      throw new ApiError(400, "Tournament registration deadline has passed");
    }

    if (!player.sports || !player.sports.includes(tournament.sport)) {
      throw new ApiError(400, "You are not eligible for this tournament sport");
    }

    if (
      !player.managerId ||
      player.managerId.toString() !== tournament.createdBy.toString()
    ) {
      throw new ApiError(403, "You arenot assigned to the tournament manager");
    }

    try {
      return await TournamentRegistration.create({
        tournamentId,
        playerId,
      });
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(
          409,
          "You have already registered for this tournament",
        );
      }

      throw error;
    }
  }

  static async getRegistrations({
    tournamentId,
    managerId,
    page = 1,
    limit = 10,
    status,
  }) {
    const tournament = await Tournament.findOne({
      _id: tournamentId,
      createdBy: managerId,
    });

    if (!tournament) {
      throw new ApiError(404, "Tournament not found under this manager");
    }

    const filter = {
      tournamentId: new mongoose.Types.ObjectId(tournamentId),
    };

    if (status) {
      filter.status = status;
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [registrations, total] = await Promise.all([
      TournamentRegistration.aggregate([
        { $match: filter },

        {
          $lookup: {
            from: "users",
            localField: "playerId",
            foreignField: "_id",
            as: "player",
          },
        },

        {
          $unwind: "$player",
        },

        {
          $project: {
            tournamentId: 1,
            playerId: 1,
            status: 1,
            submittedAt: 1,
            reviewedBy: 1,
            reviewedAt: 1,
            reviewNote: 1,

            "player.name": 1,
            "player.email": 1,
            "player.phone": 1,
            "player.sports": 1,
          },
        },

        { $sort: { submittedAt: -1 } },
        { $skip: skip },
        { $limit: Number(limit) },
      ]),

      TournamentRegistration.countDocuments(filter),
    ]);

    return {
      registrations,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPage: Math.ceil(total / Number(limit)),
      },
    };
  }

  static async reviewRegistration({
    registrationId,
    managerId,
    status,
    reviewNote,
  }) {
    const registration = await TournamentRegistration.findById(registrationId);

    if (!registration) {
      throw new ApiError(404, "Tournament registration not found");
    }

    const tournament = await Tournament.findOne({
      _id: registration.tournamentId,
      createdBy: managerId,
    });

    if (!tournament) {
      throw new ApiError(403, "You cannot review this registration");
    }

    if (registration.status !== "PENDING") {
      throw new ApiError(400, "This registration has already been reviewed");
    }

    registration.status = status;
    registration.reviewedBy = managerId;
    registration.reviewedAt = new Date();
    registration.reviewNote = reviewNote || null;

    await registration.save();

    return registration;
  }
}

module.exports = TournamentRegService;
