const Joi = require("joi");

const identifier = Joi.string()
  .trim()
  .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
  .required();

const sportEnum = [
  "CRICKET",
  "FOOTBALL",
  "BADMINTON",
  "BASKETBALL",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
];

const getPlayersSchema = {
  query: Joi.object({
    sport: Joi.string().valid(...sportEnum),

    minRating: Joi.number().min(0).max(10),

    minMatches: Joi.number().integer().min(0),

    team: Joi.string().trim(),

    excludeTeam: Joi.string().trim(),

    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    sort: Joi.string().valid("rating", "matches", "recent").default("rating"),
  }).unknown(false),
};

const topTalentSchema = {
  query: Joi.object({
    sport: Joi.string()
      .valid(...sportEnum)
      .required(),

    minRating: Joi.number().min(0).max(10).default(0),

    minMatches: Joi.number().integer().min(0).default(1),

    limit: Joi.number().integer().min(1).max(50).default(10),
  }).unknown(false),
};

const playerIdentifierSchema = {
  params: Joi.object({
    identifier,
  }),
};

const suggestedPlayersSchema = {
  params: Joi.object({
    teamId: identifier,
  }),

  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10),

    minRating: Joi.number().min(0).max(10).default(0),

    minMatches: Joi.number().integer().min(0).default(1),
  }).unknown(false),
};

module.exports = {
  getPlayersSchema,
  topTalentSchema,
  playerIdentifierSchema,
  suggestedPlayersSchema,
};
