const Joi = require("joi");

const attendanceStatus = Joi.string().valid(
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
);

// Record attendance for multiple players
const markAttendanceSchema = Joi.object({
  sessionId: Joi.string().hex().length(24).required(),

  attendance: Joi.array()
    .items(
      Joi.object({
        playerId: Joi.string().hex().length(24).required(),

        status: attendanceStatus.required(),

        checkInTime: Joi.date().iso().allow(null),

        remarks: Joi.string().trim().max(500).allow("", null),
      }),
    )
    .min(1)
    .required(),
});

// Update one player's attendance
const updateAttendanceSchema = Joi.object({
  status: attendanceStatus.required(),

  checkInTime: Joi.date().iso().allow(null),

  remarks: Joi.string().trim().max(500).allow("", null),
});

// Attendance list filters
const getAttendanceSchema = Joi.object({
  sessionId: Joi.string().hex().length(24),

  programId: Joi.string().hex().length(24),

  academyId: Joi.string().hex().length(24),

  playerId: Joi.string().hex().length(24),

  coachId: Joi.string().hex().length(24),

  status: attendanceStatus,

  fromDate: Joi.date().iso(),

  toDate: Joi.date().iso(),

  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),
});

// ID validation
const attendanceIdSchema = Joi.object({
  attendanceId: Joi.string().hex().length(24).required(),
});

// Session ID validation
const sessionIdSchema = Joi.object({
  sessionId: Joi.string().hex().length(24).required(),
});

// Player attendance summary
const playerAttendanceSchema = Joi.object({
  playerId: Joi.string().hex().length(24).required(),

  programId: Joi.string().hex().length(24),
});

module.exports = {
  markAttendanceSchema,
  updateAttendanceSchema,
  getAttendanceSchema,
  attendanceIdSchema,
  sessionIdSchema,
  playerAttendanceSchema,
};
