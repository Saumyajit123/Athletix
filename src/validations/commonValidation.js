const Joi = require("joi");

const objectId = Joi.string().hex().length(24).messages({
  "string.hex": "Invalid MongoDB ID",
  "string.length": "ID must contain 24 characters",
});

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().trim().max(100).allow(""),
  sortBy: Joi.string()
    .valid("createdAt", "updatedAt", "name", "startDate")
    .default("createdAt"),
  sortOrder: Joi.string().valid("asc", "desc").default("desc"),
});

module.exports = {
  objectId,
  paginationSchema,
};
