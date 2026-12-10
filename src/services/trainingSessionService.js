const mongoose = require("mongoose");

const TrainingSession = require("../models/trainingSession");
const TrainingProgram = require("../models/trainingProgram");
const TrainingEnrollment = require("../models/trainingEnrollment");
const Academy = require("../models/academy");
const ApiError = require("../utils/apiError");

class TrainingSessionService {
  static findSession = async (identifier) => {
    const session = await TrainingSession.findOne({
      $or: [
        ...(mongoose.Types.ObjectId.isValid(identifier)
          ? [{ _id: identifier }]
          : []),
      ],
      isDeleted: false,
    });

    if (!session) {
      throw new ApiError(404, "Training session not found");
    }

    return session;
  };

  static validateAcademyAccess = async ({ academyId, userId, role }) => {
    const academy = await Academy.findOne({
      _id: academyId,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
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

  static validateProgram = async (programId) => {
    const program = await TrainingProgram.findOne({
      _id: programId,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    });

    if (!program) {
      throw new ApiError(404, "Approved active training program not found");
    }

    return program;
  };

  static validateCoach = async ({ coachId, program }) => {
    const coachAssigned = program.coachIds.some(
      (id) => id.toString() === coachId.toString(),
    );

    if (!coachAssigned) {
      throw new ApiError(400, "Coach is not assigned to this training program");
    }

    return true;
  };

  static validateSchedule = async ({
    program,
    sessionDate,
    startAt,
    endAt,
    durationMinutes,
  }) => {
    const start = new Date(startAt);
    const end = new Date(endAt);
    const date = new Date(sessionDate);

    if (end <= start) {
      throw new ApiError(400, "Session end time must be after start time");
    }

    if (durationMinutes !== Math.round((end - start) / 60000)) {
      throw new ApiError(
        400,
        "durationMinutes does not match the session time",
      );
    }

    if (
      date < new Date(program.startDate) ||
      date > new Date(program.endDate)
    ) {
      throw new ApiError(
        400,
        "Session date must be within the training program dates",
      );
    }

    const day = date
      .toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC",
      })
      .toUpperCase();

    if (!program.trainingDays.includes(day)) {
      throw new ApiError(400, `Training session cannot be scheduled on ${day}`);
    }

    return true;
  };

  static checkCoachConflict = async ({
    coachId,
    startAt,
    endAt,
    excludeSessionId,
  }) => {
    const query = {
      coachId,
      isDeleted: false,
      status: {
        $nin: ["CANCELLED", "COMPLETED"],
      },
      startAt: { $lt: new Date(endAt) },
      endAt: { $gt: new Date(startAt) },
    };

    if (excludeSessionId) {
      query._id = { $ne: excludeSessionId };
    }

    const conflict = await TrainingSession.findOne(query);

    if (conflict) {
      throw new ApiError(
        409,
        "Coach already has another session scheduled during this time",
      );
    }
  };

  static createSession = async ({ data, userId, role }) => {
    const program = await this.validateProgram(data.programId);

    await this.validateAcademyAccess({
      academyId: program.academyId,
      userId,
      role,
    });

    await this.validateCoach({
      coachId: data.coachId,
      program,
    });

    await this.validateSchedule({
      program,
      sessionDate: data.sessionDate,
      startAt: data.startAt,
      endAt: data.endAt,
      durationMinutes: data.durationMinutes,
    });

    await this.checkCoachConflict({
      coachId: data.coachId,
      startAt: data.startAt,
      endAt: data.endAt,
    });

    const session = await TrainingSession.create({
      ...data,
      academyId: program.academyId,
      createdBy: userId,
    });

    return session;
  };

  static getAllSessions = async ({ filters, userId, role }) => {
    const { page = 1, limit = 10, fromDate, toDate, ...otherFilters } = filters;

    const query = {
      isDeleted: false,
    };

    if (otherFilters.programId) {
      query.programId = otherFilters.programId;
    }

    if (otherFilters.academyId) {
      query.academyId = otherFilters.academyId;
    }

    if (otherFilters.coachId) {
      query.coachId = otherFilters.coachId;
    }

    if (otherFilters.status) {
      query.status = otherFilters.status;
    }

    if (fromDate || toDate) {
      query.sessionDate = {};

      if (fromDate) {
        query.sessionDate.$gte = new Date(fromDate);
      }

      if (toDate) {
        query.sessionDate.$lte = new Date(toDate);
      }
    }

    if (role === "COACH") {
      query.coachId = userId;
    }

    if (role === "PLAYER") {
      const enrollments = await TrainingEnrollment.find({
        playerId: userId,
        status: "APPROVED",
      }).select("programId");

      const programIds = enrollments.map((e) => e.programId);

      query.programId = { $in: programIds };
      query.status = { $nin: ["CANCELLED"] };
    }

    const skip = (page - 1) * limit;

    const [sessions, total] = await Promise.all([
      TrainingSession.find(query)
        .sort({ sessionDate: 1, startAt: 1 })
        .skip(skip)
        .limit(limit),

      TrainingSession.countDocuments(query),
    ]);

    return {
      sessions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getSessionById = async ({ identifier, userId, role }) => {
    const session = await this.findSession(identifier);

    if (role === "COACH" && session.coachId.toString() !== userId.toString()) {
      throw new ApiError(403, "You cannot access this training session");
    }

    if (role === "PLAYER") {
      const enrollment = await TrainingEnrollment.findOne({
        programId: session.programId,
        playerId: userId,
        status: "APPROVED",
      });

      if (!enrollment) {
        throw new ApiError(
          403,
          "You are not enrolled in this training program",
        );
      }
    }

    return session;
  };

  static updateSession = async ({ sessionId, data, userId, role }) => {
    const session = await this.findSession(sessionId);

    if (["COMPLETED", "CANCELLED"].includes(session.status)) {
      throw new ApiError(
        400,
        "Completed or cancelled sessions cannot be updated",
      );
    }

    const program = await this.validateProgram(session.programId);

    await this.validateAcademyAccess({
      academyId: session.academyId,
      userId,
      role,
    });

    const updatedData = {
      ...session.toObject(),
      ...data,
    };

    await this.validateCoach({
      coachId: updatedData.coachId,
      program,
    });

    await this.validateSchedule({
      program,
      sessionDate: updatedData.sessionDate,
      startAt: updatedData.startAt,
      endAt: updatedData.endAt,
      durationMinutes: updatedData.durationMinutes,
    });

    await this.checkCoachConflict({
      coachId: updatedData.coachId,
      startAt: updatedData.startAt,
      endAt: updatedData.endAt,
      excludeSessionId: session._id,
    });

    Object.assign(session, data);
    session.updatedBy = userId;

    await session.save();

    return session;
  };

  static updateSessionStatus = async ({
    sessionId,
    status,
    reason,
    userId,
    role,
  }) => {
    const session = await this.findSession(sessionId);

    await this.validateAcademyAccess({
      academyId: session.academyId,
      userId,
      role,
    });

    if (session.status === "COMPLETED" || session.status === "CANCELLED") {
      throw new ApiError(400, "Session is already completed or cancelled");
    }

    if (status === "LIVE" && session.status !== "SCHEDULED") {
      throw new ApiError(400, "Only scheduled sessions can be started");
    }

    if (status === "COMPLETED" && session.status !== "LIVE") {
      throw new ApiError(400, "Only live sessions can be marked completed");
    }

    if (status === "CANCELLED") {
      session.cancellationReason = reason || "No reason provided";
    }

    if (status === "POSTPONED") {
      session.postponementReason = reason || "No reason provided";
    }

    session.status = status;
    session.updatedBy = userId;

    await session.save();

    return session;
  };

  static deleteSession = async ({ sessionId, userId, role }) => {
    const session = await this.findSession(sessionId);

    await this.validateAcademyAccess({
      academyId: session.academyId,
      userId,
      role,
    });

    session.isDeleted = true;
    session.status = "CANCELLED";
    session.updatedBy = userId;

    await session.save();

    return session;
  };
}

module.exports = TrainingSessionService;
