const mongoose = require("mongoose");
const slugify = require("slugify");

const TrainingProgram = require("../models/trainingProgram");
const TrainingEnrollment = require("../models/trainingEnrollment");
const Academy = require("../models/academy");
const User = require("../models/user");
const ApiError = require("../utils/apiError");

class TrainingProgramService {
  static generateSlug = async (name) => {
    const baseSlug = slugify(name, {
      lower: true,
      strict: true,
    });

    let slug = baseSlug;
    let counter = 1;

    while (await TrainingProgram.exists({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    return slug;
  };

  static findProgram = async (identifier) => {
    const filter = {
      isDeleted: false,
    };

    if (mongoose.Types.ObjectId.isValid(identifier)) {
      filter.$or = [{ _id: identifier }, { slug: identifier }];
    } else {
      filter.slug = identifier;
    }

    const program = await TrainingProgram.findOne(filter);

    if (!program) {
      throw new ApiError(404, "Training program not found");
    }

    return program;
  };

  static validateAcademyAccess = async ({ academyId, userId, role }) => {
    const academy = await Academy.findOne({
      _id: academyId,
      isDeleted: false,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
    });

    if (!academy) {
      throw new ApiError(404, "Approved active academy not found");
    }

    if (
      role === "MANAGER" &&
      academy.managerId?.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You are not authorized to manage this academy");
    }

    return academy;
  };

  static validateCoaches = async (coachIds, sport) => {
    if (!coachIds || !coachIds.length) {
      return [];
    }

    const coaches = await User.find({
      _id: { $in: coachIds },
      role: "COACH",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    }).select("_id sports");

    if (coaches.length !== coachIds.length) {
      throw new ApiError(
        400,
        "One or more coaches are invalid, inactive or not approved",
      );
    }

    const invalidCoach = coaches.find(
      (coach) => !coach.sports?.includes(sport),
    );

    if (invalidCoach) {
      throw new ApiError(
        400,
        "All assigned coaches must be qualified for the program sport",
      );
    }

    return coaches.map((coach) => coach._id);
  };

  static createProgram = async ({ data, userId, role }) => {
    const academy = await this.validateAcademyAccess({
      academyId: data.academyId,
      userId,
      role,
    });

    const coachIds = await this.validateCoaches(data.coachIds, data.sport);

    if (data.sessionsPerWeek > data.trainingDays.length) {
      throw new ApiError(
        400,
        "Sessions per week cannot exceed the number of training days",
      );
    }

    const slug = await this.generateSlug(data.name);

    const program = await TrainingProgram.create({
      ...data,
      academyId: academy._id,
      coachIds,
      slug,
      createdBy: userId,
      status: "PENDING",
      approvalStatus: "PENDING",
      isDeleted: false,
    });

    return program;
  };

  static getAllPrograms = async ({
    page = 1,
    limit = 10,
    sport,
    level,
    status,
    academyId,
    search,
    userId,
    role,
  }) => {
    // Include records where isDeleted is false OR the field is missing.
    const filter = {
      $and: [
        {
          $or: [
            { isDeleted: false },
            { isDeleted: { $exists: false } },
            { isDeleted: null },
          ],
        },
      ],
    };

    if (sport) {
      filter.$and.push({ sport });
    }

    if (level) {
      filter.$and.push({ level });
    }

    if (status) {
      filter.$and.push({ status });
    }

    if (academyId) {
      filter.$and.push({ academyId });
    }

    // Manager: only programs belonging to their academies.
    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: userId,
        $or: [
          { isDeleted: false },
          { isDeleted: { $exists: false } },
          { isDeleted: null },
        ],
      }).select("_id");

      filter.$and.push({
        academyId: {
          $in: academies.map((academy) => academy._id),
        },
      });
    }

    // Coach: only programs assigned to this coach.
    if (role === "COACH") {
      filter.$and.push({
        coachIds: userId,
      });
    }

    // Player: only approved and active programs.
    if (role === "PLAYER") {
      filter.$and.push({
        status: "ACTIVE",
        approvalStatus: "APPROVED",
      });
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$and.push({
        name: {
          $regex: escapedSearch,
          $options: "i",
        },
      });
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [programs, total] = await Promise.all([
      TrainingProgram.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),

      TrainingProgram.countDocuments(filter),
    ]);

    return {
      programs,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  };

  static getProgramById = async ({ identifier, userId, role }) => {
    const program = await this.findProgram(identifier);

    if (role === "PLAYER") {
      if (
        program.status !== "ACTIVE" ||
        program.approvalStatus !== "APPROVED"
      ) {
        throw new ApiError(404, "Training program not found");
      }
    }

    if (role === "MANAGER") {
      const academy = await Academy.findOne({
        _id: program.academyId,
        managerId: userId,
        isDeleted: false,
      });

      if (!academy) {
        throw new ApiError(
          403,
          "You are not authorized to access this program",
        );
      }
    }

    if (
      role === "COACH" &&
      !program.coachIds.some((id) => id.toString() === userId.toString())
    ) {
      throw new ApiError(403, "You are not assigned to this program");
    }

    return program;
  };

  static updateProgram = async ({ programId, data, userId, role }) => {
    const program = await this.findProgram(programId);

    await this.validateAcademyAccess({
      academyId: program.academyId,
      userId,
      role,
    });

    if (program.approvalStatus === "APPROVED") {
      throw new ApiError(
        400,
        "Approved programs cannot be modified. Contact an administrator",
      );
    }

    if (data.name && data.name !== program.name) {
      data.slug = await this.generateSlug(data.name);
    }

    const sport = data.sport || program.sport;

    if (data.coachIds !== undefined) {
      data.coachIds = await this.validateCoaches(data.coachIds, sport);
    }

    const trainingDays = data.trainingDays || program.trainingDays;
    const sessionsPerWeek = data.sessionsPerWeek || program.sessionsPerWeek;

    if (sessionsPerWeek > trainingDays.length) {
      throw new ApiError(
        400,
        "Sessions per week cannot exceed the number of training days",
      );
    }

    const startDate = data.startDate || program.startDate;
    const endDate = data.endDate || program.endDate;

    if (new Date(endDate) <= new Date(startDate)) {
      throw new ApiError(400, "End date must be after start date");
    }

    delete data.status;
    delete data.approvalStatus;
    delete data.approvedBy;
    delete data.approvedAt;
    delete data.rejectionReason;
    delete data.createdBy;
    delete data.isDeleted;

    Object.assign(program, data);

    await program.save();

    return program;
  };

  static reviewProgram = async ({
    programId,
    status,
    rejectionReason,
    userId,
  }) => {
    const program = await this.findProgram(programId);

    if (program.approvalStatus !== "PENDING") {
      throw new ApiError(400, "Only pending programs can be reviewed");
    }

    if (status === "APPROVED") {
      program.approvalStatus = "APPROVED";
      program.status = "ACTIVE";
      program.approvedBy = userId;
      program.approvedAt = new Date();
      program.rejectionReason = undefined;
    } else {
      program.approvalStatus = "REJECTED";
      program.status = "REJECTED";
      program.approvedBy = userId;
      program.approvedAt = new Date();
      program.rejectionReason = rejectionReason;
    }

    await program.save();

    return program;
  };

  static deleteProgram = async ({ programId, userId, role }) => {
    const program = await this.findProgram(programId);

    await this.validateAcademyAccess({
      academyId: program.academyId,
      userId,
      role,
    });

    program.isDeleted = true;
    program.status = "CANCELLED";

    await program.save();

    return program;
  };

  static playerEnrollment = async ({ programId, playerId }) => {
    const program = await this.findProgram(programId);

    if (program.status !== "ACTIVE" || program.approvalStatus !== "APPROVED") {
      throw new ApiError(
        400,
        "This training program is not accepting enrollments",
      );
    }

    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    });

    if (!player) {
      throw new ApiError(404, "Active approved player not found");
    }

    if (!player.sports?.includes(program.sport)) {
      throw new ApiError(400, "Player is not registered for this sport");
    }

    const existingEnrollment = await TrainingEnrollment.findOne({
      programId,
      playerId,
    });

    if (existingEnrollment) {
      throw new ApiError(
        409,
        "Player already enrolled or has an enrollment request",
      );
    }

    const approvedCount = await TrainingEnrollment.countDocuments({
      programId,
      status: "APPROVED",
    });

    const pendingCount = await TrainingEnrollment.countDocuments({
      programId,
      status: "PENDING",
    });

    let status = "PENDING";

    if (approvedCount >= program.maxEnrollment) {
      status = "WAITLISTED";
    }

    const enrollment = await TrainingEnrollment.create({
      programId: program._id,
      academyId: program.academyId,
      playerId,
      sport: program.sport,
      status,
    });

    return {
      enrollment,
      remainingSeats: Math.max(
        0,
        program.maxEnrollment - approvedCount - pendingCount,
      ),
    };
  };

  static reviewEnrollment = async ({
    programId,
    playerId,
    status,
    rejectionReason,
    userId,
    role,
  }) => {
    const program = await this.findProgram(programId);

    await this.validateAcademyAccess({
      academyId: program.academyId,
      userId,
      role,
    });

    const enrollment = await TrainingEnrollment.findOne({
      programId,
      playerId,
    });

    if (!enrollment) {
      throw new ApiError(404, "Enrollment not found");
    }

    if (enrollment.status !== "PENDING") {
      throw new ApiError(
        400,
        "Only pending enrollment requests can be reviewed",
      );
    }

    if (status === "APPROVED") {
      const approvedCount = await TrainingEnrollment.countDocuments({
        programId,
        status: "APPROVED",
      });

      if (approvedCount >= program.maxEnrollment) {
        throw new ApiError(400, "Training program enrollment capacity reached");
      }

      enrollment.status = "APPROVED";
      enrollment.rejectionReason = undefined;
    }

    if (status === "REJECTED") {
      enrollment.status = "REJECTED";
      enrollment.rejectionReason = rejectionReason;
    }

    enrollment.reviewedBy = userId;
    enrollment.reviewedAt = new Date();

    await enrollment.save();

    return enrollment;
  };

  static getProgramPlayers = async ({
    programId,
    userId,
    role,
    page = 1,
    limit = 10,
    status,
  }) => {
    const program = await this.findProgram(programId);

    await this.validateAcademyAccess({
      academyId: program.academyId,
      userId,
      role,
    });

    const filter = {
      programId,
    };

    if (status) {
      filter.status = status;
    }

    const skip = (page - 1) * limit;

    const [enrollments, total] = await Promise.all([
      TrainingEnrollment.aggregate([
        {
          $match: filter,
        },

        {
          $sort: {
            createdAt: -1,
          },
        },

        {
          $skip: skip,
        },

        {
          $limit: limit,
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
          $unwind: "$player",
        },

        {
          $project: {
            status: 1,
            enrolledAt: 1,
            reviewedAt: 1,
            rejectionReason: 1,

            player: {
              _id: "$player._id",
              name: "$player.name",
              slug: "$player.slug",
              email: "$player.email",
              sports: "$player.sports",
              profileImage: "$player.profileImage",
            },
          },
        },
      ]),

      TrainingEnrollment.countDocuments(filter),
    ]);

    return {
      program,
      enrollments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };
}

module.exports = TrainingProgramService;
