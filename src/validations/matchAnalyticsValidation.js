const Joi = require("joi");

class MatchAnalyticsValidation {
  static matchParamsSchema = Joi.object({
    matchId: Joi.string().hex().length(24).required(),
  });

  static teamParamsSchema = Joi.object({
    teamId: Joi.string().hex().length(24).required(),
  });

  static headToHeadSchema = Joi.object({
    teamAId: Joi.string().hex().length(24).required(),
    teamBId: Joi.string().hex().length(24).required(),
  });

  static paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
  });
}

module.exports = MatchAnalyticsValidation;
