const Joi = require("joi");
const mongoose = require("mongoose");

const sports = [
  "CRICKET",
  "FOOTBALL",
  "BADMINTON",
  "BASKETBALL",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
];

const objectId = Joi.string()
  .custom((value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return helpers.error("any.invalid");
    }

    return value;
  })
  .messages({
    "any.invalid": "Invalid MongoDB ID",
  });

const identifier = Joi.alternatives().try(
  objectId,
  Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .min(3)
    .max(100),
);

const createTeamSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(50).required(),

    sport: Joi.string()
      .uppercase()
      .valid(...sports)
      .required(),

    description: Joi.string().trim().max(500).allow("", null),
  }),
};

const updateTeamSchema = {
  params: Joi.object({
    identifier: identifier.required(),
  }),

  body: Joi.object({
    name: Joi.string().trim().min(3).max(50),

    sport: Joi.string()
      .trim()
      .uppercase()
      .valid(...sports),

    description: Joi.string().trim().max(500).allow("", null),

    status: Joi.string().valid("ACTIVE", "INACTIVE"),
  }).min(1),
};

const teamIdentifierSchema = {
  params: Joi.object({
    identifier: identifier.required(),
  }),
};

const addPlayersSchema = {
  params: Joi.object({
    identifier: identifier.required(),
  }),

  body: Joi.object({
    playerIds: Joi.array()
      .items(objectId.required())
      .min(1)
      .unique()
      .max(30)
      .required(),
  }),
};

const removePlayerSchema = {
  params: Joi.object({
    identifier: identifier.required(),

    playerId: objectId.required(),
  }),
};

const getTeamsSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    search: Joi.string().trim().max(100),

    sport: Joi.string()
      .uppercase()
      .valid(...sports),

    status: Joi.string().valid("ACTIVE", "INACTIVE"),

    sortBy: Joi.string()
      .valid("createdAt", "updatedAt", "name")
      .default("createdAt"),

    sortOrder: Joi.string().valid("asc", "desc").default("desc"),
  }),
};

module.exports = {
  createTeamSchema,
  updateTeamSchema,
  teamIdentifierSchema,
  addPlayersSchema,
  removePlayerSchema,
  getTeamsSchema,
};
