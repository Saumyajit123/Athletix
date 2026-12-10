const TrainingSession = require("../../models/trainingSession");
const TrainingProgram = require("../../models/trainingProgram");
const TrainingEnrollment = require("../../models/trainingEnrollment");
const Academy = require("../../models/academy");
const TrainingSessionService = require("../trainingSessionService");

class TrainingSessionEjsService {
  static getManagedAcademyIds = async (user) => {
    if (user.role !== "MANAGER") return null;

    const academies = await Academy.find({
      managerId: user._id,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    })
      .select("_id")
      .lean();

    return academies.map((academy) => academy._id);
  };

  static getSessions = async (filters = {}, user) => {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));

    const query = { isDeleted: false };

    if (filters.programId) query.programId = filters.programId;
    if (filters.academyId) query.academyId = filters.academyId;
    if (filters.coachId) query.coachId = filters.coachId;

    if (filters.status) query.status = filters.status;

    if (filters.fromDate || filters.toDate) {
      query.sessionDate = {};

      if (filters.fromDate) {
        query.sessionDate.$gte = new Date(`${filters.fromDate}T00:00:00.000Z`);
      }

      if (filters.toDate) {
        query.sessionDate.$lte = new Date(`${filters.toDate}T23:59:59.999Z`);
      }
    }

    if (filters.search) {
      const escaped = String(filters.search).replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      query.$or = [
        { sessionTitle: { $regex: escaped, $options: "i" } },
        { venue: { $regex: escaped, $options: "i" } },
      ];
    }

    if (user.role === "MANAGER") {
      const academyIds = await this.getManagedAcademyIds(user);
      const managedIds = academyIds.map((id) => id.toString());

      if (filters.academyId) {
        query.academyId = managedIds.includes(filters.academyId)
          ? filters.academyId
          : { $in: [] };
      } else {
        query.academyId = { $in: academyIds };
      }
    }

    if (user.role === "COACH") {
      query.coachId = user._id;
    }

    if (user.role === "PLAYER") {
      const enrollments = await TrainingEnrollment.find({
        playerId: user._id,
        status: "APPROVED",
      })
        .select("programId")
        .lean();

      query.programId = {
        $in: enrollments.map((item) => item.programId),
      };

      query.status = filters.status
        ? filters.status === "CANCELLED"
          ? "CANCELLED"
          : filters.status
        : { $nin: ["CANCELLED"] };
    }

    const skip = (page - 1) * limit;

    const [sessions, total] = await Promise.all([
      TrainingSession.find(query)
        .populate("programId", "name sport level")
        .populate("academyId", "name")
        .populate("coachId", "name email")
        .sort({ sessionDate: 1, startAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),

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
      filters,
    };
  };

  static getFormData = async (user) => {
    const programQuery = {
      status: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    };

    if (user.role === "MANAGER") {
      const academyIds = await this.getManagedAcademyIds(user);

      programQuery.academyId = {
        $in: academyIds,
      };
    }

    const programs = await TrainingProgram.find(programQuery)
      .populate("academyId", "name")
      .populate(
        "coachIds",
        "name email sports accountStatus approvalStatus isDeleted",
      )
      .sort({ name: 1 })
      .lean();

    const coachMap = new Map();

    programs.forEach((program) => {
      (program.coachIds || []).forEach((coach) => {
        if (
          coach &&
          coach.accountStatus === "ACTIVE" &&
          coach.approvalStatus === "APPROVED" &&
          coach.isDeleted !== true
        ) {
          coachMap.set(coach._id.toString(), coach);
        }
      });
    });

    const coaches = Array.from(coachMap.values());

    return {
      programs,
      coaches,
    };
  };

  static getSessionDetails = async (sessionId, user) => {
    const session = await TrainingSessionService.getSessionById({
      identifier: sessionId,
      userId: user._id,
      role: user.role,
    });

    if (user.role === "MANAGER") {
      const academyIds = await this.getManagedAcademyIds(user);

      const hasAccess = academyIds.some(
        (id) => id.toString() === session.academyId.toString(),
      );

      if (!hasAccess) {
        const error = new Error("You cannot access this training session");
        error.statusCode = 403;
        throw error;
      }
    }

    await session.populate([
      { path: "programId", select: "name sport level" },
      { path: "academyId", select: "name" },
      { path: "coachId", select: "name email sports" },
      { path: "createdBy", select: "name email" },
      { path: "updatedBy", select: "name email" },
    ]);

    return session;
  };

  static createSession = async (data, user) => {
    return TrainingSessionService.createSession({
      data,
      userId: user._id,
      role: user.role,
    });
  };

  static updateSession = async (sessionId, data, user) => {
    return TrainingSessionService.updateSession({
      sessionId,
      data,
      userId: user._id,
      role: user.role,
    });
  };

  static updateSessionStatus = async (sessionId, data, user) => {
    return TrainingSessionService.updateSessionStatus({
      sessionId,
      status: data.status,
      reason: data.reason,
      userId: user._id,
      role: user.role,
    });
  };

  static deleteSession = async (sessionId, user) => {
    return TrainingSessionService.deleteSession({
      sessionId,
      userId: user._id,
      role: user.role,
    });
  };
}

module.exports = TrainingSessionEjsService;
