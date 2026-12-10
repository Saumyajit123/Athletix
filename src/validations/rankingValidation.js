const Joi = require("joi");

const identifier = Joi.string()
  .trim()
  .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/);

const sportSchema = Joi.string().valid(
  "CRICKET",
  "FOOTBALL",
  "BADMINTON",
  "BASKETBALL",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
);

const rankingQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    sport: sportSchema,

    tournament: identifier,

    team: identifier,

    sort: Joi.string().valid("rating", "matches", "score").default("score"),
  }).unknown(false),
};

const topPlayersQuerySchema = {
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(10),

    sport: sportSchema.required(),

    tournament: identifier,

    sort: Joi.string().valid("rating", "matches", "score").default("score"),
  }).unknown(false),
};

const playerRankingIdentifierSchema = {
  params: Joi.object({
    identifier: identifier.required(),
  }),
};

const tournamentRankingSchema = {
  params: Joi.object({
    identifier: identifier.required(),
  }),

  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    sort: Joi.string().valid("rating", "matches", "score").default("score"),
  }).unknown(false),
};

const sportRankingSchema = {
  params: Joi.object({
    sport: sportSchema.required(),
  }),

  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    tournament: identifier,

    sort: Joi.string().valid("rating", "matches", "score").default("score"),
  }).unknown(false),
};

module.exports = {
  rankingQuerySchema,
  topPlayersQuerySchema,
  playerRankingIdentifierSchema,
  tournamentRankingSchema,
  sportRankingSchema,
};
