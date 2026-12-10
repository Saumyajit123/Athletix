const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const createSquadSchema = Joi.object({
  matchId: objectId.required(),
  teamId: objectId.required(),

  players: Joi.array()
    .items(
      Joi.object({
        playerId: objectId.required(),
        position: Joi.string().trim().max(50).allow(""),
        isStarting: Joi.boolean().default(false),
        isCaptain: Joi.boolean().default(false),
        jerseyNumber: Joi.number().integer().min(1).allow(null),
        selectionNotes: Joi.string().trim().max(1000).allow(""),
      }),
    )
    .min(1)
    .required(),

  squadNotes: Joi.string().trim().max(3000).allow(""),
});

const updateSquadSchema = Joi.object({
  players: Joi.array()
    .items(
      Joi.object({
        playerId: objectId.required(),
        position: Joi.string().trim().max(50).allow(""),
        isStarting: Joi.boolean().default(false),
        isCaptain: Joi.boolean().default(false),
        jerseyNumber: Joi.number().integer().min(1).allow(null),
        selectionNotes: Joi.string().trim().max(1000).allow(""),
      }),
    )
    .min(1),

  squadNotes: Joi.string().trim().max(3000).allow(""),
}).min(1);

const getSquadSchema = Joi.object({
  matchId: objectId.required(),
  teamId: objectId.required(),
});

const getMatchAvailabilitySchema = Joi.object({
  matchId: objectId.required(),
  teamId: objectId.required(),
});

const squadParamsSchema = Joi.object({
  squadId: objectId.required(),
});

const listSquadsSchema = Joi.object({
  matchId: objectId,
  teamId: objectId,
  squadStatus: Joi.string().valid("DRAFT", "SUBMITTED", "LOCKED"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = {
  createSquadSchema,
  updateSquadSchema,
  getSquadSchema,
  getMatchAvailabilitySchema,
  squadParamsSchema,
  listSquadsSchema,
};
