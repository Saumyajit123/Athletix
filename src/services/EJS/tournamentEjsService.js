const mongoose = require("mongoose");
const Tournament = require("../../models/tournament");
const ApiError = require("../../utils/apiError");

class TournamentEjsService {
  static sports = [
    "CRICKET",
    "FOOTBALL",
    "BADMINTON",
    "BASKETBALL",
    "TENNIS",
    "SWIMMING",
    "RELAY RACE",
  ];

  static formats = ["KNOCKOUT", "ROUND_ROBIN"];

  static statuses = [
    "DRAFT",
    "PENDING_APPROVAL",
    "APPROVED",
    "REJECTED",
    "ONGOING",
    "COMPLETED",
    "CANCELLED",
  ];

  static publicStatuses = ["APPROVED", "ONGOING", "COMPLETED"];

  static getRole(user) {
    return String(user?.role || user?.roleName || "").toUpperCase();
  }

  static getUserId(user) {
    return user?._id || user?.id;
  }

  static ensureRole(user) {
    const role = this.getRole(user);

    if (!["ADMIN", "MANAGER", "COACH", "PLAYER"].includes(role)) {
      throw new ApiError(403, "You are not authorized to access tournaments");
    }

    if (!this.getUserId(user)) {
      throw new ApiError(401, "User ID is missing");
    }

    return role;
  }

  static isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }

  static escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  static makeSlug(name) {
    return String(name || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  static async generateUniqueSlug(name, excludeId = null) {
    const baseSlug = this.makeSlug(name);

    if (!baseSlug) {
      throw new ApiError(400, "Please provide a valid tournament name");
    }

    let slug = baseSlug;
    let counter = 1;

    while (
      await Tournament.findOne({
        slug,
        ...(excludeId ? { _id: { $ne: excludeId } } : {}),
      })
        .select("_id")
        .lean()
    ) {
      slug = `${baseSlug}-${counter++}`;
    }

    return slug;
  }

  static async findTournament(identifier) {
    if (!identifier || typeof identifier !== "string") {
      return null;
    }

    const query = this.isValidId(identifier)
      ? { _id: identifier }
      : { slug: identifier };

    return Tournament.findOne(query).lean();
  }

  static async getTournamentList(user, filters = {}) {
    const role = this.ensureRole(user);
    const userId = this.getUserId(user);

    const page = Math.max(parseInt(filters.page, 10) || 1, 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const match = {};

    if (role === "MANAGER") {
      match.createdBy = new mongoose.Types.ObjectId(String(userId));
    }

    if (role === "COACH" || role === "PLAYER") {
      match.status = { $in: this.publicStatuses };
    }

    if (role === "ADMIN" || role === "MANAGER") {
      if (filters.status && this.statuses.includes(filters.status)) {
        match.status = filters.status;
      }
    }

    if (filters.sport && this.sports.includes(filters.sport)) {
      match.sport = filters.sport;
    }

    const search = String(filters.search || "").trim();

    if (search) {
      const escapedSearch = this.escapeRegex(search);

      match.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { slug: { $regex: escapedSearch, $options: "i" } },
        { venue: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const [result] = await Tournament.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: "users",
                localField: "createdBy",
                foreignField: "_id",
                pipeline: [
                  {
                    $project: {
                      name: 1,
                      email: 1,
                    },
                  },
                ],
                as: "creator",
              },
            },
            {
              $unwind: {
                path: "$creator",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                name: 1,
                slug: 1,
                sport: 1,
                format: 1,
                venue: 1,
                startDate: 1,
                endDate: 1,
                registrationDeadline: 1,
                status: 1,
                createdAt: 1,
                rejectionReason: 1,
                creator: 1,
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    ]);

    const total = result?.total?.[0]?.count || 0;

    return {
      tournaments: result?.data || [],
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      filters: {
        search,
        status: filters.status || "",
        sport: filters.sport || "",
      },
    };
  }

  static async getFormData() {
    return {
      sports: this.sports,
      formats: this.formats,
    };
  }

  static validateTournamentData(data) {
    const errors = [];

    const name = String(data.name || "").trim();
    const venue = String(data.venue || "").trim();

    if (!name) {
      errors.push("Tournament name is required.");
    } else if (name.length < 2 || name.length > 100) {
      errors.push("Tournament name must be between 2 and 100 characters.");
    }

    if (!this.sports.includes(data.sport)) {
      errors.push("Please select a valid sport.");
    }

    if (!this.formats.includes(data.format)) {
      errors.push("Please select a valid tournament format.");
    }

    if (!venue) {
      errors.push("Venue is required.");
    }

    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);
    const registrationDeadline = new Date(data.registrationDeadline);

    if (
      !data.startDate ||
      !data.endDate ||
      !data.registrationDeadline ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      Number.isNaN(registrationDeadline.getTime())
    ) {
      errors.push("Valid tournament dates are required.");
    } else {
      if (endDate < startDate) {
        errors.push("End date must be after or equal to the start date.");
      }

      if (registrationDeadline > startDate) {
        errors.push("Registration deadline must be before the start date.");
      }
    }

    return errors;
  }

  static async createTournament(user, data) {
    if (this.ensureRole(user) !== "MANAGER") {
      throw new ApiError(403, "Only Managers can create tournaments");
    }

    const errors = this.validateTournamentData(data);

    if (errors.length) {
      throw new ApiError(400, errors.join(" "));
    }

    const slug = await this.generateUniqueSlug(data.name);

    return Tournament.create({
      name: data.name.trim(),
      slug,
      sport: data.sport,
      format: data.format,
      venue: data.venue.trim(),
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      registrationDeadline: new Date(data.registrationDeadline),
      rules: String(data.rules || "").trim(),
      status: "PENDING_APPROVAL",
      createdBy: this.getUserId(user),
      approvedBy: null,
      reviewedAt: null,
      rejectionReason: null,
    });
  }

  static async getTournamentDetails(user, identifier) {
    const role = this.ensureRole(user);
    const tournament = await this.findTournament(identifier);

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    if (
      role === "MANAGER" &&
      String(tournament.createdBy) !== String(this.getUserId(user))
    ) {
      throw new ApiError(403, "You cannot access this tournament");
    }

    if (
      (role === "COACH" || role === "PLAYER") &&
      !this.publicStatuses.includes(tournament.status)
    ) {
      throw new ApiError(404, "Tournament not found");
    }

    return tournament;
  }

  static async updateTournament(user, identifier, data) {
    const role = this.ensureRole(user);

    if (!["MANAGER", "ADMIN"].includes(role)) {
      throw new ApiError(403, "You are not allowed to update tournaments");
    }

    const tournament = await this.findTournament(identifier);

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    if (
      role === "MANAGER" &&
      String(tournament.createdBy) !== String(this.getUserId(user))
    ) {
      throw new ApiError(403, "You can update only your own tournaments");
    }

    if (
      role === "MANAGER" &&
      !["DRAFT", "PENDING_APPROVAL"].includes(tournament.status)
    ) {
      throw new ApiError(
        400,
        "Only draft or pending-approval tournaments can be updated",
      );
    }

    const errors = this.validateTournamentData(data);

    if (errors.length) {
      throw new ApiError(400, errors.join(" "));
    }

    const updateData = {
      name: data.name.trim(),
      slug: await this.generateUniqueSlug(data.name, tournament._id),
      sport: data.sport,
      format: data.format,
      venue: data.venue.trim(),
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      registrationDeadline: new Date(data.registrationDeadline),
      rules: String(data.rules || "").trim(),
    };

    if (role === "MANAGER") {
      updateData.status = "PENDING_APPROVAL";
      updateData.approvedBy = null;
      updateData.reviewedAt = null;
      updateData.rejectionReason = null;
    }

    return Tournament.findByIdAndUpdate(
      tournament._id,
      { $set: updateData },
      { new: true, runValidators: true },
    );
  }

  static async reviewTournament(user, identifier, data) {
    if (this.ensureRole(user) !== "ADMIN") {
      throw new ApiError(403, "Only Admin can review tournaments");
    }

    const decision = String(data.decision || "").toUpperCase();

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      throw new ApiError(400, "Invalid review decision");
    }

    const tournament = await this.findTournament(identifier);

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    if (tournament.status !== "PENDING_APPROVAL") {
      throw new ApiError(
        400,
        "Only pending-approval tournaments can be reviewed",
      );
    }

    const rejectionReason = String(data.rejectionReason || "").trim();

    if (decision === "REJECTED" && !rejectionReason) {
      throw new ApiError(400, "Please provide a rejection reason");
    }

    return Tournament.findByIdAndUpdate(
      tournament._id,
      {
        $set: {
          status: decision,
          approvedBy: decision === "APPROVED" ? this.getUserId(user) : null,
          reviewedAt: new Date(),
          rejectionReason: decision === "REJECTED" ? rejectionReason : null,
        },
      },
      { new: true, runValidators: true },
    );
  }
}

module.exports = TournamentEjsService;
