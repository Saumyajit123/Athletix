const Joi = require("joi");

class EventCertificateValidation {
  static createCertificate = Joi.object({
    eventId: Joi.string().hex().length(24).required(),
    playerId: Joi.string().hex().length(24).required(),

    certificateType: Joi.string()
      .valid("PARTICIPATION", "WINNER", "RUNNER_UP", "SPECIAL_ACHIEVEMENT")
      .required(),

    title: Joi.string().trim().min(3).max(150).required(),
    description: Joi.string().trim().max(1000).allow("").optional(),
  });

  static certificateId = Joi.object({
    certificateId: Joi.string()
      .trim()
      .uppercase()
      .pattern(/^SPORTSYNC-[A-F0-9]{12}$/)
      .required(),
  });

  static listCertificates = Joi.object({
    academyId: Joi.string().hex().length(24).optional(),
    eventId: Joi.string().hex().length(24).optional(),
    playerId: Joi.string().hex().length(24).optional(),

    certificateType: Joi.string()
      .valid("PARTICIPATION", "WINNER", "RUNNER_UP", "SPECIAL_ACHIEVEMENT")
      .optional(),

    status: Joi.string().valid("ISSUED", "REVOKED").optional(),

    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
  });

  static playerCertificates = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
  });

  static revokeCertificate = Joi.object({
    reason: Joi.string().trim().min(5).max(500).required(),
  });
}

module.exports = EventCertificateValidation;
