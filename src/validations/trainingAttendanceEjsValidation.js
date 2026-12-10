const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const attendanceStatus = Joi.string().valid(
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
);

const listSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    status: attendanceStatus.optional(),
    sessionId: objectId.optional(),
    programId: objectId.optional(),
    playerId: objectId.optional(),
    fromDate: Joi.date().iso().optional(),
    toDate: Joi.date().iso().optional(),
  }),
};

const sessionIdSchema = {
  params: Joi.object({
    sessionId: objectId.required(),
  }),
};

const playerIdSchema = {
  params: Joi.object({
    playerId: objectId.required(),
  }),
};

const markAttendanceSchema = {
  params: Joi.object({
    sessionId: objectId.required(),
  }),

  body: Joi.object({
    attendance: Joi.array()
      .items(
        Joi.object({
          playerId: objectId.required(),
          status: attendanceStatus.required(),
          remarks: Joi.string().trim().max(500).allow("").optional(),
        }),
      )
      .min(1)
      .required(),
  }),
};

module.exports = {
  listSchema,
  sessionIdSchema,
  playerIdSchema,
  markAttendanceSchema,
};
