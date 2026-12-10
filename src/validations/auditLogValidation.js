const Joi = require("joi");

const auditLogListSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    actorId: Joi.string().hex().length(24),

    action: Joi.string().trim().uppercase(),

    resource: Joi.string().trim().uppercase(),

    resourceId: Joi.string().hex().length(24),

    status: Joi.string().valid("SUCCESS", "FAILED"),

    startDate: Joi.date().iso(),

    endDate: Joi.date().iso(),

    sort: Joi.string().valid("newest", "oldest").default("newest"),
  })
    .custom((value, helpers) => {
      if (value.startDate && value.endDate) {
        if (new Date(value.startDate) > new Date(value.endDate)) {
          return helpers.error("any.invalid");
        }
      }

      return value;
    })
    .unknown(false),
};

const auditLogIdentifierSchema = {
  params: Joi.object({
    identifier: Joi.string().hex().length(24).required(),
  }).required(),
};

module.exports = {
  auditLogListSchema,
  auditLogIdentifierSchema,
};
