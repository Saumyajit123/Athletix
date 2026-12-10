const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const eventTypes = [
  "SPORTS_CAMP",
  "WORKSHOP",
  "FITNESS_CHALLENGE",
  "EXHIBITION",
  "TRIAL",
  "FRIENDLY_MATCH",
  "ACADEMY_EVENT",
];

const sports = [
  "FOOTBALL",
  "CRICKET",
  "BASKETBALL",
  "BADMINTON",
  "TENNIS",
  "SWIMMING",
  "ATHLETICS",
  "VOLLEYBALL",
  "OTHER",
];

const eventStatuses = [
  "PENDING",
  "UPCOMING",
  "ONGOING",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
];

const registrationStatuses = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "WAITLISTED",
  "CANCELLED",
];

const createEventSchema = Joi.object({
  name: Joi.string().trim().min(3).max(100).required(),

  description: Joi.string().trim().min(10).required(),

  eventType: Joi.string()
    .valid(...eventTypes)
    .required(),

  sport: Joi.string()
    .valid(...sports)
    .required(),

  academyId: objectId.required(),

  venue: Joi.object({
    name: Joi.string().required(),
    address: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().optional(),
    country: Joi.string().default("India"),
  }).required(),

  startDate: Joi.date().required(),

  endDate: Joi.date().greater(Joi.ref("startDate")).required(),

  registrationDeadline: Joi.date().less(Joi.ref("startDate")).required(),

  maxParticipants: Joi.number().integer().min(1).required(),

  registrationFee: Joi.number().min(0).default(0),

  ageLimit: Joi.object({
    minimum: Joi.number().integer().min(1).optional(),
    maximum: Joi.number().integer().min(1).optional(),
  }).optional(),

  eligibility: Joi.string().optional(),

  requirements: Joi.array().items(Joi.string()).default([]),
});

const updateEventSchema = Joi.object({
  name: Joi.string().trim().min(3).max(100),

  description: Joi.string().trim().min(10),

  eventType: Joi.string().valid(...eventTypes),

  sport: Joi.string().valid(...sports),

  venue: Joi.object({
    name: Joi.string(),
    address: Joi.string(),
    city: Joi.string(),
    state: Joi.string(),
    country: Joi.string(),
  }),

  startDate: Joi.date(),

  endDate: Joi.date(),

  registrationDeadline: Joi.date(),

  maxParticipants: Joi.number().integer().min(1),

  registrationFee: Joi.number().min(0),

  ageLimit: Joi.object({
    minimum: Joi.number().integer().min(1),
    maximum: Joi.number().integer().min(1),
  }),

  eligibility: Joi.string(),

  requirements: Joi.array().items(Joi.string()),
}).min(1);

const eventIdSchema = Joi.object({
  eventId: objectId.required(),
});

const listEventsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),

  sport: Joi.string().valid(...sports),

  eventType: Joi.string().valid(...eventTypes),

  status: Joi.string().valid(...eventStatuses),

  city: Joi.string(),

  academyId: objectId,

  search: Joi.string().trim(),

  fromDate: Joi.date(),

  toDate: Joi.date(),
});

const reviewEventSchema = Joi.object({
  status: Joi.string().valid("APPROVED", "REJECTED").required(),

  rejectionReason: Joi.string().when("status", {
    is: "REJECTED",
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
});

const registerEventSchema = Joi.object({
  notes: Joi.string().max(500).optional(),
});

const registrationIdSchema = Joi.object({
  eventId: objectId.required(),
  playerId: objectId.required(),
});

const reviewRegistrationSchema = Joi.object({
  status: Joi.string().valid("APPROVED", "REJECTED").required(),

  rejectionReason: Joi.string().when("status", {
    is: "REJECTED",
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
});

const listParticipantsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),

  status: Joi.string().valid(...registrationStatuses),
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  listEventsSchema,
  reviewEventSchema,
  registerEventSchema,
  registrationIdSchema,
  reviewRegistrationSchema,
  listParticipantsSchema,
};
