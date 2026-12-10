const Joi = require("joi");

const notificationListSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    unreadOnly: Joi.boolean().default(false),
  }).unknown(false),
};

const notificationIdSchema = {
  params: Joi.object({
    notificationId: Joi.string()
      .trim()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),
  }),
};

module.exports = {
  notificationListSchema,
  notificationIdSchema,
};
