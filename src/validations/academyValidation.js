const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const sports = Joi.array()
  .items(
    Joi.string()
      .trim()
      .uppercase()
      .valid(
        "FOOTBALL",
        "CRICKET",
        "BASKETBALL",
        "BADMINTON",
        "TENNIS",
        "SWIMMING",
        "RELAY RACE",
      ),
  )
  .min(1)
  .required();

const addressSchema = Joi.object({
  street: Joi.string().trim().optional(),
  city: Joi.string().trim().optional(),
  state: Joi.string().trim().optional(),
  country: Joi.string().trim().optional(),
  postalCode: Joi.string().trim().optional(),
});

const createAcademySchema = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(2000).optional(),
    sports,
    address: addressSchema.optional(),
    contactEmail: Joi.string().email().lowercase().optional(),
    contactPhone: Joi.string().trim().optional(),
    managerId: objectId.optional(),
  }),
};

const updateAcademySchema = {
  params: Joi.object({
    academyId: objectId.required(),
  }),

  body: Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(2000).optional(),
    sports: sports.optional(),
    address: addressSchema.optional(),
    contactEmail: Joi.string().email().lowercase().optional(),
    contactPhone: Joi.string().trim().optional(),
    managerId: objectId.allow(null).optional(),
  }).min(1),
};

const getAcademySchema = {
  params: Joi.object({
    academyId: Joi.string().trim().required(),
  }),
};

const reviewAcademySchema = {
  params: Joi.object({
    academyId: objectId.required(),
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

const listAcademiesSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sport: Joi.string().trim().uppercase().optional(),
    status: Joi.string()
      .valid("PENDING", "ACTIVE", "REJECTED", "SUSPENDED")
      .optional(),
    search: Joi.string().trim().optional(),
  }),
};

module.exports = {
  createAcademySchema,
  updateAcademySchema,
  getAcademySchema,
  reviewAcademySchema,
  listAcademiesSchema,
};
