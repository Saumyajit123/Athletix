const Joi = require("joi");

const sportSchema = Joi.string().valid(
  "CRICKET",
  "FOOTBALL",
  "BADMINTON",
  "BASKETBALL",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
);

const rankingQueryEjsSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    sport: sportSchema.allow(""),

    tournament: Joi.string()
      .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
      .allow(""),

    team: Joi.string()
      .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
      .allow(""),

    sort: Joi.string().valid("score", "rating", "matches").default("score"),
  }).unknown(false),
};

const rankingPlayerParamsEjsSchema = {
  params: Joi.object({
    identifier: Joi.string()
      .trim()
      .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
      .required(),
  }).unknown(false),
};

module.exports = {
  rankingQueryEjsSchema,
  rankingPlayerParamsEjsSchema,
};
