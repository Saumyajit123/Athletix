const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const createSchema = {
  body: Joi.object({
    programId: objectId.required(),
    coachId: objectId.required(),

    sessionTitle: Joi.string().trim().min(3).max(150).required(),
    description: Joi.string().trim().max(1000).allow(""),

    objectives: Joi.alternatives().try(
      Joi.array().items(Joi.string().trim().max(300)),
      Joi.string().allow(""),
    ),

    sessionDate: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required(),

    startTime: Joi.string()
      .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
      .required(),

    endTime: Joi.string()
      .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
      .required(),

    venue: Joi.string().trim().min(2).max(200).required(),
  }),
};

const updateSchema = {
  params: Joi.object({
    sessionId: objectId.required(),
  }),

  body: Joi.object({
    programId: objectId.required(),
    coachId: objectId.required(),

    sessionTitle: Joi.string().trim().min(3).max(150).required(),
    description: Joi.string().trim().max(1000).allow(""),

    objectives: Joi.alternatives().try(
      Joi.array().items(Joi.string().trim().max(300)),
      Joi.string().allow(""),
    ),

    sessionDate: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required(),

    startTime: Joi.string()
      .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
      .required(),

    endTime: Joi.string()
      .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
      .required(),

    venue: Joi.string().trim().min(2).max(200).required(),
  }),
};

const idSchema = {
  params: Joi.object({
    sessionId: objectId.required(),
  }),
};

const listSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),

    programId: objectId,
    academyId: objectId,
    coachId: objectId,

    status: Joi.string().valid(
      "SCHEDULED",
      "LIVE",
      "COMPLETED",
      "CANCELLED",
      "POSTPONED",
    ),

    fromDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
    toDate: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),

    search: Joi.string().trim().allow(""),
  }),
};

const statusSchema = {
  params: Joi.object({
    sessionId: objectId.required(),
  }),

  body: Joi.object({
    status: Joi.string()
      .valid("LIVE", "COMPLETED", "CANCELLED", "POSTPONED")
      .required(),

    reason: Joi.string().trim().max(500).allow(""),
  }),
};

module.exports = {
  createSchema,
  updateSchema,
  idSchema,
  listSchema,
  statusSchema,
};
