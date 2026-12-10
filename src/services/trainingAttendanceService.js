const mongoose = require("mongoose");

const TrainingAttendance = require("../models/trainingAttendance");
const TrainingSession = require("../models/trainingSession");
const TrainingProgram = require("../models/trainingProgram");
const TrainingEnrollment = require("../models/trainingEnrollment");
const Academy = require("../models/academy");
const User = require("../models/user");

const ApiError = require("../utils/apiError");

class TrainingAttendanceService {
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
      throw new ApiError(403, "You are not authorized to access this academy");
    }

    return academy;
  };

  static findSession = async (sessionId) => {
    const session = await TrainingSession.findOne({
      _id: sessionId,
      isDeleted: false,
    });

    if (!session) {
      throw new ApiError(404, "Training session not found");
    }

    return session;
  };

  static validateSessionPermission = async ({ session, userId, role }) => {
    if (role === "COACH") {
      if (session.coachId.toString() !== userId.toString()) {
        throw new ApiError(
          403,
          "You are not authorized to record attendance for this session",
        );
      }
    }

    if (role === "MANAGER") {
      await this.validateAcademyAccess({
        academyId: session.academyId,
        userId,
        role,
      });
    }

    if (role === "ADMIN") {
      await this.validateAcademyAccess({
        academyId: session.academyId,
        userId,
        role,
      });
    }
  };

  static validateEnrolledPlayers = async ({ programId, playerIds }) => {
    const uniquePlayerIds = [...new Set(playerIds.map((id) => id.toString()))];

    const enrolledPlayers = await TrainingEnrollment.find({
      programId,
      playerId: { $in: uniquePlayerIds },
      status: "APPROVED",
    }).select("playerId");

    const enrolledPlayerIds = enrolledPlayers.map((enrollment) =>
      enrollment.playerId.toString(),
    );

    const invalidPlayers = uniquePlayerIds.filter(
      (playerId) => !enrolledPlayerIds.includes(playerId),
    );

    if (invalidPlayers.length) {
      throw new ApiError(
        400,
        `Players are not approved for this program: ${invalidPlayers.join(", ")}`,
      );
    }

    return uniquePlayerIds;
  };

  static resolveCheckInTime = (status, checkInTime) => {
    if (["PRESENT", "LATE"].includes(status)) {
      return checkInTime || new Date();
    }

    return null;
  };

  static markAttendance = async ({ sessionId, attendance, userId, role }) => {
    const session = await this.findSession(sessionId);

    if (session.status === "CANCELLED" || session.status === "POSTPONED") {
      throw new ApiError(
        400,
        "Attendance cannot be recorded for cancelled or postponed sessions",
      );
    }

    await this.validateSessionPermission({
      session,
      userId,
      role,
    });

    const playerIds = attendance.map((item) => item.playerId);

    if (new Set(playerIds.map(String)).size !== playerIds.length) {
      throw new ApiError(400, "Duplicate players found in attendance request");
    }

    const validPlayerIds = await this.validateEnrolledPlayers({
      programId: session.programId,
      playerIds,
    });

    const attendanceRecords = attendance.map((item) => ({
      sessionId: session._id,
      programId: session.programId,
      academyId: session.academyId,
      coachId: session.coachId,
      playerId: item.playerId,
      status: item.status,
      checkInTime: this.resolveCheckInTime(item.status, item.checkInTime),
      remarks: item.remarks || "",
      recordedBy: userId,
    }));

    try {
      const records = await TrainingAttendance.insertMany(attendanceRecords, {
        ordered: false,
      });

      return {
        inserted: records.length,
        records,
      };
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(
          409,
          "Attendance already exists for one or more players in this session",
        );
      }

      throw error;
    }
  };

  static getAllAttendance = async ({ filters, userId, role }) => {
    const { page = 1, limit = 10, fromDate, toDate, ...otherFilters } = filters;

    const query = {};

    if (otherFilters.sessionId) {
      query.sessionId = otherFilters.sessionId;
    }

    if (otherFilters.programId) {
      query.programId = otherFilters.programId;
    }

    if (otherFilters.academyId) {
      query.academyId = otherFilters.academyId;
    }

    if (otherFilters.playerId) {
      query.playerId = otherFilters.playerId;
    }

    if (otherFilters.coachId) {
      query.coachId = otherFilters.coachId;
    }

    if (otherFilters.status) {
      query.status = otherFilters.status;
    }

    if (fromDate || toDate) {
      query.createdAt = {};

      if (fromDate) {
        query.createdAt.$gte = new Date(fromDate);
      }

      if (toDate) {
        query.createdAt.$lte = new Date(toDate);
      }
    }

    if (role === "COACH") {
      query.coachId = userId;
    }

    if (role === "PLAYER") {
      query.playerId = userId;
    }

    if (role === "MANAGER") {
      const academies = await Academy.find({
        managerId: userId,
        isDeleted: false,
      }).select("_id");

      query.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    const skip = (page - 1) * limit;

    const [attendance, total] = await Promise.all([
      TrainingAttendance.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      TrainingAttendance.countDocuments(query),
    ]);

    return {
      attendance,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static updateAttendance = async ({ attendanceId, data, userId, role }) => {
    const record = await TrainingAttendance.findById(attendanceId);

    if (!record) {
      throw new ApiError(404, "Attendance record not found");
    }

    const session = await this.findSession(record.sessionId);

    await this.validateSessionPermission({
      session,
      userId,
      role,
    });

    record.status = data.status;

    record.checkInTime = this.resolveCheckInTime(data.status, data.checkInTime);

    record.remarks = data.remarks || "";
    record.updatedBy = userId;

    await record.save();

    return record;
  };

  static getPlayerAttendance = async ({
    playerId,
    programId,
    userId,
    role,
  }) => {
    if (role === "PLAYER" && playerId.toString() !== userId.toString()) {
      throw new ApiError(403, "Players can only view their own attendance");
    }

    const query = { playerId };

    if (programId) {
      query.programId = programId;
    }

    const attendance = await TrainingAttendance.find(query).sort({
      createdAt: -1,
    });

    const total = attendance.length;

    const present = attendance.filter(
      (item) => item.status === "PRESENT",
    ).length;

    const late = attendance.filter((item) => item.status === "LATE").length;

    const absent = attendance.filter((item) => item.status === "ABSENT").length;

    const excused = attendance.filter(
      (item) => item.status === "EXCUSED",
    ).length;

    const attendancePercentage =
      total === 0 ? 0 : ((present + late) / total) * 100;

    return {
      playerId,
      totalSessions: total,
      present,
      late,
      absent,
      excused,
      attendancePercentage: Number(attendancePercentage.toFixed(2)),
      records: attendance,
    };
  };

  static getSessionAttendanceReport = async ({ sessionId, userId, role }) => {
    const session = await this.findSession(sessionId);

    await this.validateSessionPermission({
      session,
      userId,
      role,
    });

    const records = await TrainingAttendance.aggregate([
      {
        $match: {
          sessionId: session._id,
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
        $unwind: {
          path: "$player",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          playerId: 1,
          status: 1,
          checkInTime: 1,
          remarks: 1,
          playerName: "$player.name",
          playerEmail: "$player.email",
        },
      },
      {
        $sort: {
          playerName: 1,
        },
      },
    ]);

    const total = records.length;

    const present = records.filter(
      (record) => record.status === "PRESENT",
    ).length;

    const late = records.filter((record) => record.status === "LATE").length;

    const absent = records.filter(
      (record) => record.status === "ABSENT",
    ).length;

    const excused = records.filter(
      (record) => record.status === "EXCUSED",
    ).length;

    return {
      session,
      summary: {
        total,
        present,
        late,
        absent,
        excused,
        attendancePercentage:
          total === 0
            ? 0
            : Number((((present + late) / total) * 100).toFixed(2)),
      },
      records,
    };
  };
}

module.exports = TrainingAttendanceService;
