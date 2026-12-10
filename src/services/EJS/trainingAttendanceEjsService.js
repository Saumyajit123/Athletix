const mongoose = require("mongoose");

const TrainingAttendance = require("../../models/trainingAttendance");
const TrainingSession = require("../../models/trainingSession");
const TrainingEnrollment = require("../../models/trainingEnrollment");
const Academy = require("../../models/academy");

class TrainingAttendanceEjsService {
  static toObjectId = (id) => {
    if (id instanceof mongoose.Types.ObjectId) {
      return id;
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error("Invalid ID");
      error.statusCode = 400;
      throw error;
    }

    return new mongoose.Types.ObjectId(id);
  };

  static getManagedAcademyIds = async (user) => {
    if (user.role !== "MANAGER") {
      return [];
    }

    const academies = await Academy.aggregate([
      {
        $match: {
          managerId: this.toObjectId(user._id),
          isDeleted: { $ne: true },
        },
      },
      {
        $project: {
          _id: 1,
        },
      },
    ]);

    return academies.map((academy) => academy._id);
  };

  static getAttendance = async (filters = {}, user) => {
    const page = Math.max(Number(filters.page) || 1, 1);
    const limit = Math.min(Math.max(Number(filters.limit) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const match = {};

    // Filter by attendance status.
    if (filters.status) {
      match.status = filters.status;
    }

    // Role-based access.
    if (user.role === "COACH") {
      match.coachId = this.toObjectId(user._id);
    }

    if (user.role === "MANAGER") {
      const academyIds = await this.getManagedAcademyIds(user);

      match.academyId = {
        $in: academyIds,
      };
    }

    if (user.role === "PLAYER") {
      match.playerId = this.toObjectId(user._id);
    }

    if (filters.programId) {
      match.programId = this.toObjectId(filters.programId);
    }

    if (filters.sessionId) {
      match.sessionId = this.toObjectId(filters.sessionId);
    }

    const pipeline = [
      {
        $match: match,
      },

      // Get session details.
      {
        $lookup: {
          from: "trainingsessions",
          localField: "sessionId",
          foreignField: "_id",
          as: "session",
        },
      },
      {
        $unwind: "$session",
      },

      // Apply session date filters.
      ...(filters.fromDate || filters.toDate
        ? [
            {
              $match: {
                "session.sessionDate": {
                  ...(filters.fromDate
                    ? { $gte: new Date(filters.fromDate) }
                    : {}),
                  ...(filters.toDate
                    ? {
                        $lt: (() => {
                          const date = new Date(filters.toDate);
                          date.setDate(date.getDate() + 1);
                          return date;
                        })(),
                      }
                    : {}),
                },
              },
            },
          ]
        : []),

      // Get program details.
      {
        $lookup: {
          from: "trainingprograms",
          localField: "programId",
          foreignField: "_id",
          as: "program",
        },
      },
      {
        $unwind: {
          path: "$program",
          preserveNullAndEmptyArrays: true,
        },
      },

      // Get player details.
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

      // Get coach details.
      {
        $lookup: {
          from: "users",
          localField: "coachId",
          foreignField: "_id",
          as: "coach",
        },
      },
      {
        $unwind: {
          path: "$coach",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $sort: {
          createdAt: -1,
        },
      },

      // Pagination and total count.
      {
        $facet: {
          records: [
            {
              $skip: skip,
            },
            {
              $limit: limit,
            },
            {
              $project: {
                status: 1,
                checkInTime: 1,
                remarks: 1,
                createdAt: 1,

                playerId: {
                  _id: "$player._id",
                  name: "$player.name",
                  email: "$player.email",
                },

                sessionId: {
                  _id: "$session._id",
                  sessionTitle: "$session.sessionTitle",
                  sessionDate: "$session.sessionDate",
                  status: "$session.status",
                },

                programId: {
                  _id: "$program._id",
                  name: "$program.name",
                  sport: "$program.sport",
                },

                coachId: {
                  _id: "$coach._id",
                  name: "$coach.name",
                  email: "$coach.email",
                },
              },
            },
          ],

          total: [
            {
              $count: "count",
            },
          ],
        },
      },
    ];

    const result = await TrainingAttendance.aggregate(pipeline);

    const records = result[0]?.records || [];
    const total = result[0]?.total[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      records,

      filters: {
        page,
        limit,
        status: filters.status || "",
        fromDate: filters.fromDate || "",
        toDate: filters.toDate || "",
        programId: filters.programId || "",
        sessionId: filters.sessionId || "",
      },

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(totalPages, 1),
      },
    };
  };

  static validateSessionAccess = async (sessionId, user) => {
    const sessionObjectId = this.toObjectId(sessionId);
    const userObjectId = this.toObjectId(user._id);

    const result = await TrainingSession.aggregate([
      {
        $match: {
          _id: sessionObjectId,
          isDeleted: { $ne: true },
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
        $unwind: {
          path: "$program",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          sessionTitle: 1,
          description: 1,
          objectives: 1,
          sessionDate: 1,
          startAt: 1,
          endAt: 1,
          durationMinutes: 1,
          venue: 1,
          status: 1,
          programId: 1,
          academyId: 1,
          coachId: 1,
          createdBy: 1,
          "program._id": 1,
          "program.name": 1,
          "program.sport": 1,
          "program.level": 1,
        },
      },
    ]);

    const session = result[0];

    if (!session) {
      const error = new Error("Training session not found");
      error.statusCode = 404;
      throw error;
    }

    // Coach can access only sessions assigned to them.
    if (
      user.role === "COACH" &&
      session.coachId.toString() !== userObjectId.toString()
    ) {
      const error = new Error(
        "You are not authorized to access this training session",
      );
      error.statusCode = 403;
      throw error;
    }

    // Manager can access only sessions belonging to their academies.
    if (user.role === "MANAGER") {
      const academies = await Academy.aggregate([
        {
          $match: {
            _id: session.academyId,
            managerId: userObjectId,
            status: "ACTIVE",
            approvalStatus: "APPROVED",
            isDeleted: false,
          },
        },
        {
          $project: {
            _id: 1,
          },
        },
      ]);

      if (!academies.length) {
        const error = new Error(
          "You are not authorized to access this training session",
        );
        error.statusCode = 403;
        throw error;
      }
    }

    // Admin can access sessions from active, approved academies.
    if (user.role === "ADMIN") {
      const academies = await Academy.aggregate([
        {
          $match: {
            _id: session.academyId,
            status: "ACTIVE",
            approvalStatus: "APPROVED",
            isDeleted: false,
          },
        },
      ]);

      if (!academies.length) {
        const error = new Error("Approved active academy not found");
        error.statusCode = 404;
        throw error;
      }
    }

    // Players can access only sessions in programs they are enrolled in.
    if (user.role === "PLAYER") {
      const enrollment = await TrainingEnrollment.aggregate([
        {
          $match: {
            programId: session.programId,
            playerId: userObjectId,
            status: "APPROVED",
          },
        },
        {
          $limit: 1,
        },
      ]);

      if (!enrollment.length) {
        const error = new Error(
          "You are not enrolled in this training program",
        );
        error.statusCode = 403;
        throw error;
      }
    }

    return session;
  };

  // Get training sessions with program, coach and academy details.
  static getSessions = async (filters = {}, user) => {
    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 10;
    const skip = (page - 1) * limit;

    const match = {
      isDeleted: { $ne: true },
    };

    if (filters.status) {
      match.status = filters.status;
    }

    if (filters.programId) {
      match.programId = this.toObjectId(filters.programId);
    }

    if (filters.sessionId) {
      match._id = this.toObjectId(filters.sessionId);
    }

    if (filters.fromDate || filters.toDate) {
      match.sessionDate = {};

      if (filters.fromDate) {
        match.sessionDate.$gte = new Date(filters.fromDate);
      }

      if (filters.toDate) {
        match.sessionDate.$lte = new Date(filters.toDate);
      }
    }

    if (user.role === "COACH") {
      match.coachId = this.toObjectId(user._id);
    }

    if (user.role === "MANAGER") {
      const academyIds = await this.getManagedAcademyIds(user);

      match.academyId = {
        $in: academyIds,
      };
    }

    const pipeline = [
      {
        $match: match,
      },
    ];

    // Players see sessions only for approved enrollments.
    if (user.role === "PLAYER") {
      pipeline.push(
        {
          $lookup: {
            from: "trainingenrollments",
            let: {
              sessionProgramId: "$programId",
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      {
                        $eq: ["$programId", "$$sessionProgramId"],
                      },
                      {
                        $eq: ["$playerId", this.toObjectId(user._id)],
                      },
                      {
                        $eq: ["$status", "APPROVED"],
                      },
                    ],
                  },
                },
              },
              {
                $limit: 1,
              },
            ],
            as: "enrollment",
          },
        },
        {
          $match: {
            "enrollment.0": { $exists: true },
          },
        },
      );
    }

    pipeline.push(
      {
        $lookup: {
          from: "trainingprograms",
          localField: "programId",
          foreignField: "_id",
          as: "program",
        },
      },
      {
        $unwind: {
          path: "$program",
          preserveNullAndEmptyArrays: true,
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
        $unwind: {
          path: "$coach",
          preserveNullAndEmptyArrays: true,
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
        $unwind: {
          path: "$academy",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $sort: {
          sessionDate: -1,
          startAt: -1,
        },
      },
      {
        $facet: {
          sessions: [
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                sessionTitle: 1,
                sessionDate: 1,
                startAt: 1,
                endAt: 1,
                durationMinutes: 1,
                venue: 1,
                status: 1,
                programId: 1,
                academyId: 1,
                coachId: 1,
                "program._id": 1,
                "program.name": 1,
                "program.sport": 1,
                "coach._id": 1,
                "coach.name": 1,
                "coach.email": 1,
                "academy._id": 1,
                "academy.name": 1,
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    );

    const result = await TrainingSession.aggregate(pipeline);
    const sessions = result[0]?.sessions || [];
    const total = result[0]?.total[0]?.count || 0;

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

  static getMarkData = async (sessionId, user) => {
    const session = await this.validateSessionAccess(sessionId, user);

    if (["CANCELLED", "POSTPONED"].includes(session.status)) {
      const error = new Error(
        "Attendance cannot be marked for cancelled or postponed sessions",
      );
      error.statusCode = 400;
      throw error;
    }

    const enrolledPlayers = await TrainingEnrollment.aggregate([
      {
        $match: {
          programId: session.programId,
          status: "APPROVED",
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
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $lookup: {
          from: "trainingattendances",
          let: {
            enrolledPlayerId: "$playerId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    {
                      $eq: ["$sessionId", session._id],
                    },
                    {
                      $eq: ["$playerId", "$$enrolledPlayerId"],
                    },
                  ],
                },
              },
            },
            {
              $limit: 1,
            },
          ],
          as: "attendance",
        },
      },
      {
        $unwind: {
          path: "$attendance",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: "$player._id",
          name: "$player.name",
          email: "$player.email",
          attendance: {
            _id: "$attendance._id",
            status: "$attendance.status",
            checkInTime: "$attendance.checkInTime",
            remarks: "$attendance.remarks",
          },
        },
      },
      {
        $sort: {
          name: 1,
        },
      },
    ]);

    return {
      session,
      enrolledPlayers,
    };
  };

  static saveAttendance = async ({ sessionId, attendance, user }) => {
    const session = await this.validateSessionAccess(sessionId, user);

    if (["CANCELLED", "POSTPONED"].includes(session.status)) {
      const error = new Error(
        "Attendance cannot be recorded for cancelled or postponed sessions",
      );
      error.statusCode = 400;
      throw error;
    }

    if (!Array.isArray(attendance) || attendance.length === 0) {
      const error = new Error(
        "Please provide attendance for at least one player",
      );
      error.statusCode = 400;
      throw error;
    }

    const playerIds = attendance.map((item) => this.toObjectId(item.playerId));

    const uniquePlayerIds = new Set(playerIds.map(String));

    if (uniquePlayerIds.size !== playerIds.length) {
      const error = new Error("Duplicate players found in attendance");
      error.statusCode = 400;
      throw error;
    }

    const approvedPlayers = await TrainingEnrollment.aggregate([
      {
        $match: {
          programId: session.programId,
          playerId: {
            $in: playerIds,
          },
          status: "APPROVED",
        },
      },
      {
        $project: {
          playerId: 1,
        },
      },
    ]);

    const approvedPlayerIds = new Set(
      approvedPlayers.map((item) => item.playerId.toString()),
    );

    const invalidPlayers = playerIds.filter(
      (id) => !approvedPlayerIds.has(id.toString()),
    );

    if (invalidPlayers.length) {
      const error = new Error(
        "One or more players are not approved for this training program",
      );
      error.statusCode = 400;
      throw error;
    }

    const validStatuses = ["PRESENT", "ABSENT", "LATE", "EXCUSED"];

    const operations = attendance.map((item, index) => {
      if (!validStatuses.includes(item.status)) {
        const error = new Error("Invalid attendance status");
        error.statusCode = 400;
        throw error;
      }

      const checkInTime = ["PRESENT", "LATE"].includes(item.status)
        ? new Date()
        : null;

      return {
        updateOne: {
          filter: {
            sessionId: session._id,
            playerId: playerIds[index],
          },
          update: {
            $set: {
              programId: session.programId,
              academyId: session.academyId,
              coachId: session.coachId,
              status: item.status,
              checkInTime,
              remarks: item.remarks || "",
              updatedBy: this.toObjectId(user._id),
            },
            $setOnInsert: {
              recordedBy: this.toObjectId(user._id),
            },
          },
          upsert: true,
        },
      };
    });

    return TrainingAttendance.bulkWrite(operations, {
      ordered: true,
    });
  };

  static getSessionReport = async (sessionId, user) => {
    const session = await this.validateSessionAccess(sessionId, user);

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
          sessionId: 1,
          programId: 1,
          academyId: 1,
          coachId: 1,
          status: 1,
          checkInTime: 1,
          remarks: 1,
          createdAt: 1,
          updatedAt: 1,
          playerId: {
            _id: "$player._id",
            name: "$player.name",
            email: "$player.email",
          },
        },
      },
      {
        $sort: {
          "playerId.name": 1,
        },
      },
    ]);

    const total = records.length;
    const present = records.filter((item) => item.status === "PRESENT").length;
    const late = records.filter((item) => item.status === "LATE").length;
    const absent = records.filter((item) => item.status === "ABSENT").length;
    const excused = records.filter((item) => item.status === "EXCUSED").length;

    return {
      session,
      records,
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
    };
  };

  static getPlayerReport = async (playerId, programId, user) => {
    const playerObjectId = this.toObjectId(playerId);

    if (
      user.role === "PLAYER" &&
      playerObjectId.toString() !== user._id.toString()
    ) {
      const error = new Error("You can only view your own attendance");
      error.statusCode = 403;
      throw error;
    }

    const match = {
      playerId: playerObjectId,
    };

    if (programId) {
      match.programId = this.toObjectId(programId);
    }

    const records = await TrainingAttendance.aggregate([
      {
        $match: match,
      },
      {
        $lookup: {
          from: "trainingsessions",
          localField: "sessionId",
          foreignField: "_id",
          as: "session",
        },
      },
      {
        $unwind: {
          path: "$session",
          preserveNullAndEmptyArrays: true,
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
        $unwind: {
          path: "$program",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          playerId: 1,
          status: 1,
          checkInTime: 1,
          remarks: 1,
          createdAt: 1,
          sessionId: {
            _id: "$session._id",
            sessionTitle: "$session.sessionTitle",
            sessionDate: "$session.sessionDate",
            startAt: "$session.startAt",
            endAt: "$session.endAt",
            status: "$session.status",
          },
          programId: {
            _id: "$program._id",
            name: "$program.name",
            sport: "$program.sport",
          },
        },
      },
      {
        $sort: {
          "sessionId.sessionDate": -1,
        },
      },
    ]);

    const total = records.length;
    const present = records.filter((item) => item.status === "PRESENT").length;
    const late = records.filter((item) => item.status === "LATE").length;
    const absent = records.filter((item) => item.status === "ABSENT").length;
    const excused = records.filter((item) => item.status === "EXCUSED").length;

    return {
      playerId: playerObjectId,
      totalSessions: total,
      present,
      late,
      absent,
      excused,
      attendancePercentage:
        total === 0 ? 0 : Number((((present + late) / total) * 100).toFixed(2)),
      records,
    };
  };
}

module.exports = TrainingAttendanceEjsService;
