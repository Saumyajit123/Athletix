const Joi = require("joi");

const sports = [
  "FOOTBALL",
  "CRICKET",
  "BASKETBALL",
  "BADMINTON",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
];

const sportsSchema = Joi.alternatives().try(
  Joi.array()
    .items(Joi.string().valid(...sports))
    .min(1),
  Joi.string()
    .valid(...sports)
    .custom((value) => [value]),
);

const addressSchema = Joi.object({
  street: Joi.string().trim().allow(""),
  city: Joi.string().trim().allow(""),
  state: Joi.string().trim().allow(""),
  country: Joi.string().trim().allow(""),
  postalCode: Joi.string().trim().allow(""),
});

const createSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(2000).allow(""),
    sports: sportsSchema.required(),
    address: addressSchema,
    contactEmail: Joi.string().email().allow(""),
    contactPhone: Joi.string().trim().allow(""),
    managerId: Joi.string().hex().length(24).allow(""),
  }),
};

const updateSchema = {
  params: Joi.object({
    academyId: Joi.string().hex().length(24).required(),
  }),

  body: Joi.object({
    name: Joi.string().trim().min(3).max(100),
    description: Joi.string().trim().max(2000).allow(""),
    sports: sportsSchema,
    address: addressSchema,
    contactEmail: Joi.string().email().allow(""),
    contactPhone: Joi.string().trim().allow(""),
    managerId: Joi.string().hex().length(24).allow("", null),
  }).min(1),
};

const idSchema = {
  params: Joi.object({
    academyId: Joi.string().hex().length(24).required(),
  }),
};

const listSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sport: Joi.string().valid(...sports),
    status: Joi.string().valid("PENDING", "ACTIVE", "REJECTED", "SUSPENDED"),
    search: Joi.string().trim().allow(""),
  }),
};

const reviewSchema = {
  params: Joi.object({
    academyId: Joi.string().hex().length(24).required(),
  }),

  body: Joi.object({
    status: Joi.string().valid("APPROVED", "REJECTED").required(),

    rejectionReason: Joi.string().trim().when("status", {
      is: "REJECTED",
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
  }),
};

module.exports = {
  createSchema,
  updateSchema,
  idSchema,
  listSchema,
  reviewSchema,
};
