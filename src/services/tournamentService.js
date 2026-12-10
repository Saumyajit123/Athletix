const Tournament = require("../models/tournament");
const ApiError = require("../utils/apiError");
const createUniqueSlug = require("../utils/createUniqueSlug");
const mongoose = require("mongoose");

class TournamentService {
  static async createTournament(data, managerId) {
    const slug = await createUniqueSlug(Tournament, data.name);

    const tournament = await Tournament.create({
      ...data,
      slug,
      createdBy: managerId,
      status: "PENDING_APPROVAL",
    });

    return tournament;
  }

  static async getAllTournament(query) {
    const {
      page = 1,
      limit = 10,
      search,
      sortBy = "createdAt",
      sortOrder = "desc",
      sport,
      status,
    } = query;

    const filter = {};

    if (sport) {
      filter.sport = sport;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    const allowedSortFields = ["createdAt", "updatedAt", "name", "startDate"];

    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

    const skip = (Number(page) - 1) * Number(limit);

    const sort = {
      [safeSortBy]: sortOrder === "asc" ? 1 : -1,
    };

    const [tournaments, total] = await Promise.all([
      Tournament.find(filter).sort(sort).skip(skip).limit(Number(limit)).lean(),

      Tournament.countDocuments(filter),
    ]);

    return {
      tournaments,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  }

  static async getTournamentBySlug(slug) {
    const tournament = await Tournament.findOne({ slug }).lean();

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    return tournament;
  }

  static updateTournament = async ({ tournamentId, managerId, data }) => {
    if (!mongoose.Types.ObjectId.isValid(tournamentId)) {
      throw new ApiError(400, "Invalid tournament ID");
    }

    const existingTournament = await Tournament.findOne({
      _id: tournamentId,
      createdBy: managerId,
    });

    if (!existingTournament) {
      throw new ApiError(404, "Tournament not found or you are not its owner");
    }

    const updatedData = {
      ...existingTournament.toObject(),
      ...data,
    };

    const startDate = new Date(updatedData.startDate);
    const endDate = new Date(updatedData.endDate);
    const registrationDeadline = new Date(updatedData.registrationDeadline);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      Number.isNaN(registrationDeadline.getTime())
    ) {
      throw new ApiError(400, "Invalid tournament dates");
    }

    if (endDate <= startDate) {
      throw new ApiError(400, "End date must be after start date");
    }

    if (registrationDeadline >= startDate) {
      throw new ApiError(
        400,
        "Registration deadline must be before start date",
      );
    }

    const updateFields = { ...data };

    if (data.name && data.name !== existingTournament.name) {
      updateFields.slug = await createUniqueSlug(
        Tournament,
        data.name,
        tournamentId,
      );
    }

    const updatedTournament = await Tournament.findOneAndUpdate(
      {
        _id: tournamentId,
        createdBy: managerId,
      },
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedTournament) {
      throw new ApiError(404, "Tournament not found");
    }

    return updatedTournament;
  };

  static async deleteTournament({ tournamentId, userId, role }) {
    if (!mongoose.Types.ObjectId.isValid(tournamentId)) {
      throw new ApiError(400, "Invalid tournament ID");
    }

    const query = {
      _id: tournamentId,
      approvalStatus: {
        $in: ["DRAFT", "REJECTED"],
      },
    };

    if (role === "MANAGER") {
      query.createdBy = userId;
    } else if (role !== "ADMIN") {
      throw new ApiError(403, "You are not authorized to delete tournaments");
    }

    const tournament = await Tournament.findOneAndDelete(query);

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    return tournament;
  }

  static async reviewTournament({
    tournamentId,
    managerId,
    role,
    status,
    rejectionReason,
  }) {
    if (!["APPROVED", "REJECTED"].includes(status)) {
      throw new ApiError(400, "Invalid tournament approval status");
    }

    const tournament = await Tournament.findOne({
      _id: tournamentId,
      status: "PENDING_APPROVAL",
    });

    if (!tournament) {
      throw new ApiError(404, "Pending tournament not found");
    }

    if (
      role === "MANAGER" &&
      tournament.createdBy.toString() === managerId.toString()
    ) {
      throw new ApiError(403, "You cannot approve your own tournament");
    }

    if (status === "REJECTED" && !rejectionReason?.trim()) {
      throw new ApiError(400, "Rejection reason is required");
    }

    tournament.status = status;

    if (status === "APPROVED") {
      tournament.approvedBy = managerId;
    } else {
      tournament.approvedBy = null;
    }

    tournament.reviewedAt = new Date();

    tournament.rejectionReason =
      status === "REJECTED" ? rejectionReason.trim() : null;

    await tournament.save();

    return tournament;
  }
}

module.exports = TournamentService;
