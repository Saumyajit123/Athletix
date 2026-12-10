const Joi = require("joi");
const { objectId, paginationSchema } = require("./commonValidation");

const createTournamentSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    sport: Joi.string()
      .valid(
        "CRICKET",
        "FOOTBALL",
        "BADMINTON",
        "BASKETBALL",
        "TENNIS",
        "RELAY RACE",
      )
      .required(),
    format: Joi.string().valid("KNOCKOUT", "ROUND_ROBIN").required(),
    venue: Joi.string().trim().min(3).max(150).required(),
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().greater(Joi.ref("startDate")).required(),
    registrationDeadline: Joi.date()
      .iso()
      .less(Joi.ref("startDate"))
      .required(),
    rules: Joi.string().trim().max(2000).allow(""),
  }),
};

const updateTournamentSchema = {
  params: Joi.object({
    tournamentId: Joi.string().hex().length(24).required(),
  }),
  body: Joi.object({
    name: Joi.string().trim().min(3).max(100),
    sport: Joi.string().valid(
      "CRICKET",
      "FOOTBALL",
      "BADMINTON",
      "BASKETBALL",
      "TENNIS",
      "RELAY RACE",
    ),
    format: Joi.string().valid("KNOCKOUT", "ROUND_ROBIN"),
    venue: Joi.string().trim().min(3).max(150),
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso(),
    registrationDeadline: Joi.date().iso(),
    rules: Joi.string().trim().max(2000).allow(""),
  }).min(1),
};

const getTournamentSchema = {
  params: Joi.object({
    slug: Joi.string().trim().min(1).max(150).required(),
  }),
};

const listTournamentSchema = {
  query: paginationSchema.keys({
    sport: Joi.string().valid(
      "CRICKET",
      "FOOTBALL",
      "BADMINTON",
      "BASKETBALL",
      "TENNIS",
      "RELAY RACE",
    ),

    status: Joi.string().valid(
      "DRAFT",
      "PENDING_APPROVAL",
      "APPROVED",
      "REJECTED",
      "ONGOING",
      "COMPLETED",
      "CANCELLED",
    ),
  }),
};

module.exports = {
  createTournamentSchema,
  updateTournamentSchema,
  getTournamentSchema,
  listTournamentSchema,
};
