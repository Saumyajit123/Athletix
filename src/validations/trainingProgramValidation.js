const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const sports = [
  "FOOTBALL",
  "CRICKET",
  "BASKETBALL",
  "BADMINTON",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
];

const createProgramSchema = {
  body: Joi.object({
    academyId: objectId.required(),

    name: Joi.string().trim().min(3).max(100).required(),

    description: Joi.string().trim().allow("").optional(),

    sport: Joi.string()
      .valid(...sports)
      .required(),

    level: Joi.string()
      .valid("BEGINNER", "INTERMEDIATE", "ADVANCED")
      .required(),

    coachIds: Joi.array().items(objectId).optional(),

    startDate: Joi.date().iso().required(),

    endDate: Joi.date().iso().greater(Joi.ref("startDate")).required(),

    trainingDays: Joi.array()
      .items(
        Joi.string().valid(
          "MONDAY",
          "TUESDAY",
          "WEDNESDAY",
          "THURSDAY",
          "FRIDAY",
          "SATURDAY",
          "SUNDAY",
        ),
      )
      .min(1)
      .unique()
      .required(),

    sessionsPerWeek: Joi.number().integer().min(1).max(7).required(),

    sessionDurationMinutes: Joi.number().integer().min(15).max(480).required(),

    maxEnrollment: Joi.number().integer().min(1).required(),

    fees: Joi.number().min(0).default(0),

    venue: Joi.string().trim().optional(),
  }),
};

const updateProgramSchema = {
  params: Joi.object({
    programId: objectId.required(),
  }),

  body: Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(2000).optional(),
    sport: Joi.string()
      .valid(...sports)
      .optional(),
    level: Joi.string()
      .valid("BEGINNER", "INTERMEDIATE", "ADVANCED")
      .optional(),
    coachIds: Joi.array().items(objectId).optional(),
    startDate: Joi.date().iso().optional(),
    endDate: Joi.date().iso().optional(),
    trainingDays: Joi.array()
      .items(
        Joi.string().valid(
          "MONDAY",
          "TUESDAY",
          "WEDNESDAY",
          "THURSDAY",
          "FRIDAY",
          "SATURDAY",
          "SUNDAY",
        ),
      )
      .min(1)
      .unique()
      .optional(),
    sessionsPerWeek: Joi.number().integer().min(1).max(7).optional(),
    sessionDurationMinutes: Joi.number().integer().min(15).max(480).optional(),
    maxEnrollment: Joi.number().integer().min(1).optional(),
    fees: Joi.number().min(0).optional(),
    venue: Joi.string().trim().optional(),
  }).min(1),
};

const getProgramSchema = {
  params: Joi.object({
    identifier: Joi.string().trim().required(),
  }),
};

const listProgramsSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sport: Joi.string()
      .valid(...sports)
      .optional(),
    level: Joi.string()
      .valid("BEGINNER", "INTERMEDIATE", "ADVANCED")
      .optional(),
    status: Joi.string()
      .valid("PENDING", "ACTIVE", "COMPLETED", "CANCELLED", "REJECTED")
      .optional(),
    academyId: objectId.optional(),
    search: Joi.string().trim().optional(),
  }),
};

const reviewProgramSchema = {
  params: Joi.object({
    programId: objectId.required(),
  }),

  body: Joi.object({
    status: Joi.string().valid("APPROVED", "REJECTED").required(),

    rejectionReason: Joi.string()
      .trim()
      .allow("")
      .when("status", {
        is: "REJECTED",
        then: Joi.string().trim().min(1).required(),
        otherwise: Joi.optional(),
      }),
  }),
};

const enrollmentSchema = {
  params: Joi.object({
    programId: objectId.required(),
  }),
};

const enrollmentReviewSchema = {
  params: Joi.object({
    programId: objectId.required(),
    playerId: objectId.required(),
  }),

  body: Joi.object({
    status: Joi.string().valid("APPROVED", "REJECTED").required(),

    rejectionReason: Joi.string().trim().when("status", {
      is: "REJECTED",
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  }),
};

const getProgramPlayersSchema = {
  params: Joi.object({
    programId: objectId.required(),
  }),

  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    status: Joi.string()
      .valid(
        "PENDING",
        "APPROVED",
        "REJECTED",
        "WAITLISTED",
        "WITHDRAWN",
        "COMPLETED",
      )
      .optional(),
  }),
};

module.exports = {
  createProgramSchema,
  updateProgramSchema,
  getProgramSchema,
  listProgramsSchema,
  reviewProgramSchema,
  enrollmentSchema,
  enrollmentReviewSchema,
  getProgramPlayersSchema,
};
