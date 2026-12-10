const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const reviewTournamentSchema = {
  params: Joi.object({
    tournamentId: objectId.required(),
  }),

  body: Joi.object({
    status: Joi.string().valid("APPROVED", "REJECTED").required(),

    rejectionReason: Joi.string().trim().max(500).when("status", {
      is: "REJECTED",
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  }),
};

const registerTournamentSchema = {
  params: Joi.object({
    tournamentId: objectId.required(),
  }),
};

const reviewRegistrationSchema = {
  params: Joi.object({
    registrationId: objectId.required(),
  }),

  body: Joi.object({
    status: Joi.string().valid("APPROVED", "REJECTED", "WAITLISTED").required(),

    reviewNote: Joi.string().trim().max(500).allow(""),
  }),
};

const getRegistrationsSchema = {
  params: Joi.object({
    tournamentId: objectId.required(),
  }),

  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),

    status: Joi.string().valid("PENDING", "APPROVED", "REJECTED", "WAITLISTED"),
  }),
};

module.exports = {
  reviewTournamentSchema,
  registerTournamentSchema,
  reviewRegistrationSchema,
  getRegistrationsSchema,
};
