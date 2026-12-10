const Joi = require("joi");

const identifier = Joi.string()
  .trim()
  .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
  .required();

const getPlayerAnalyticsSchema = {
  params: Joi.object({
    identifier,
  }),

  query: Joi.object({
    sport: Joi.string().trim().uppercase().optional(),
  }),
};

module.exports = {
  getPlayerAnalyticsSchema,
};
