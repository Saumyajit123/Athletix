const Joi = require("joi");

const identifier = Joi.string()
  .trim()
  .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
  .required();

const getTournamentAnalyticsSchema = {
  params: Joi.object({
    identifier,
  }),
};

module.exports = {
  getTournamentAnalyticsSchema,
};
