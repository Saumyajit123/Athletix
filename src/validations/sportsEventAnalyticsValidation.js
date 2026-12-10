const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const dateFilterSchema = {
  fromDate: Joi.date().optional(),
  toDate: Joi.date().optional(),
  academyId: objectId.optional(),
};

const overviewSchema = Joi.object(dateFilterSchema);

const sportAnalyticsSchema = Joi.object(dateFilterSchema);

const eventTypeAnalyticsSchema = Joi.object(dateFilterSchema);

const popularEventsSchema = Joi.object({
  ...dateFilterSchema,
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const registrationTrendsSchema = Joi.object({
  ...dateFilterSchema,
});

const revenueAnalyticsSchema = Joi.object(dateFilterSchema);

const eventAnalyticsSchema = Joi.object({
  eventId: objectId.required(),
});

const academyAnalyticsSchema = Joi.object({
  academyId: objectId.required(),
});

module.exports = {
  overviewSchema,
  sportAnalyticsSchema,
  eventTypeAnalyticsSchema,
  popularEventsSchema,
  registrationTrendsSchema,
  revenueAnalyticsSchema,
  eventAnalyticsSchema,
  academyAnalyticsSchema,
};
