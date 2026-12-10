const Joi = require("joi");

const identifier = Joi.string()
  .trim()
  .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
  .required();

const createMatchSchema = {
  params: Joi.object({
    tournamentIdentifier: identifier,
  }),

  body: Joi.object({
    teamA: identifier,
    teamB: identifier,
    round: Joi.string().trim().min(2).max(50).required(),
    scheduledAt: Joi.date().iso().greater("now").required(),
    venue: Joi.string().trim().min(3).max(200).required(),
    name: Joi.string().trim().min(3).max(100).allow(null, ""),
  })
    .custom((value, helpers) => {
      if (value.teamA === value.teamB) {
        return helpers.error("any.invalid");
      }

      return value;
    })
    .unknown(false),
};

const updateMatchSchema = {
  params: Joi.object({
    identifier,
  }),
  body: Joi.object({
    round: Joi.string().trim().min(2).max(50),
    scheduledAt: Joi.date().iso().greater("now"),
    venue: Joi.string().trim().min(3).max(200),
    name: Joi.string().trim().min(3).max(100).allow(null, ""),
  })
    .min(1)
    .unknown(false),
};

const matchIdentifierSchema = {
  params: Joi.object({
    identifier,
  }),
};

const matchListSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    status: Joi.string().valid(
      "SCHEDULED",
      "LIVE",
      "COMPLETED",
      "CANCELLED",
      "POSTPONED",
    ),
    tournament: Joi.string().trim(),
    team: Joi.string().trim(),
    round: Joi.string().trim(),
  }).unknown(false),
};

const completeMatchSchema = {
  params: Joi.object({
    identifier,
  }),
  body: Joi.object({
    scoreA: Joi.number().min(0).required(),
    scoreB: Joi.number().min(0).required(),
    resultSummary: Joi.string().trim().max(1000).allow("", null),
  }).unknown(false),
};

const changeMatchStatusSchema = {
  params: Joi.object({
    identifier,
  }),
  body: Joi.object({
    status: Joi.string().valid("CANCELLED", "POSTPONED").required(),
    statusReason: Joi.string().trim().min(5).max(500).required(),
  }).unknown(false),
};

module.exports = {
  createMatchSchema,
  updateMatchSchema,
  matchIdentifierSchema,
  matchListSchema,
  completeMatchSchema,
  changeMatchStatusSchema,
};
