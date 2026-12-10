const Joi = require("joi");

const createSessionSchema = Joi.object({
  programId: Joi.string().hex().length(24).required(),

  coachId: Joi.string().hex().length(24).required(),

  sessionTitle: Joi.string().trim().min(3).max(150).required(),

  description: Joi.string().trim().max(1000).allow("", null),

  objectives: Joi.array().items(Joi.string().trim().max(200)).default([]),

  sessionDate: Joi.date().iso().required(),

  startAt: Joi.date().iso().required(),

  endAt: Joi.date().iso().required(),

  durationMinutes: Joi.number().integer().min(15).max(480).required(),

  venue: Joi.string().trim().min(2).max(200).required(),
});

const updateSessionSchema = Joi.object({
  coachId: Joi.string().hex().length(24),

  sessionTitle: Joi.string().trim().min(3).max(150),

  description: Joi.string().trim().max(1000).allow("", null),

  objectives: Joi.array().items(Joi.string().trim().max(200)),

  sessionDate: Joi.date().iso(),

  startAt: Joi.date().iso(),

  endAt: Joi.date().iso(),

  durationMinutes: Joi.number().integer().min(15).max(480),

  venue: Joi.string().trim().min(2).max(200),
}).min(1);

const getSessionSchema = Joi.object({
  identifier: Joi.string().required(),
});

const listSessionsSchema = Joi.object({
  programId: Joi.string().hex().length(24),

  coachId: Joi.string().hex().length(24),

  academyId: Joi.string().hex().length(24),

  status: Joi.string().valid(
    "SCHEDULED",
    "LIVE",
    "COMPLETED",
    "CANCELLED",
    "POSTPONED",
  ),

  fromDate: Joi.date().iso(),

  toDate: Joi.date().iso(),

  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid("LIVE", "COMPLETED", "CANCELLED", "POSTPONED")
    .required(),

  reason: Joi.string().trim().max(500).allow("", null),
});

module.exports = {
  createSessionSchema,
  updateSessionSchema,
  getSessionSchema,
  listSessionsSchema,
  updateStatusSchema,
};
