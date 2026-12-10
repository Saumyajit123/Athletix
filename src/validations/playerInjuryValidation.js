const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const createInjurySchema = Joi.object({
  playerId: objectId.required(),
  teamId: objectId.allow(null),
  academyId: objectId.allow(null),
  sport: Joi.string().trim().uppercase().required(),
  injuryType: Joi.string().trim().min(2).max(100).required(),
  bodyPart: Joi.string().trim().min(2).max(100).required(),
  severity: Joi.string()
    .valid("MILD", "MODERATE", "SEVERE", "CRITICAL")
    .required(),
  description: Joi.string().trim().min(5).max(2000).required(),
  injuryDate: Joi.date().required(),
  expectedRecoveryDate: Joi.date().allow(null),
  treatmentPlan: Joi.string().trim().max(3000).allow(""),
  medicalNotes: Joi.string().trim().max(5000).allow(""),
  clearanceRequired: Joi.boolean().default(true),
});

const updateInjurySchema = Joi.object({
  injuryType: Joi.string().trim().min(2).max(100),
  bodyPart: Joi.string().trim().min(2).max(100),
  severity: Joi.string().valid("MILD", "MODERATE", "SEVERE", "CRITICAL"),
  description: Joi.string().trim().min(5).max(2000),
  expectedRecoveryDate: Joi.date().allow(null),
  treatmentPlan: Joi.string().trim().max(3000).allow(""),
  medicalNotes: Joi.string().trim().max(5000).allow(""),
  status: Joi.string().valid(
    "REPORTED",
    "UNDER_TREATMENT",
    "RECOVERING",
    "RETURN_REVIEW",
    "CHRONIC",
  ),
}).min(1);

const getInjurySchema = Joi.object({
  injuryId: objectId.required(),
});

const getPlayerInjurySchema = Joi.object({
  playerId: objectId.required(),
});

const listInjuriesSchema = Joi.object({
  playerId: objectId,
  teamId: objectId,
  academyId: objectId,
  sport: Joi.string().trim().uppercase(),
  severity: Joi.string().valid("MILD", "MODERATE", "SEVERE", "CRITICAL"),
  status: Joi.string().valid(
    "REPORTED",
    "UNDER_TREATMENT",
    "RECOVERING",
    "RETURN_REVIEW",
    "RECOVERED",
    "CHRONIC",
    "CANCELLED",
  ),
  fromDate: Joi.date(),
  toDate: Joi.date(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const recoveryUpdateSchema = Joi.object({
  progressPercentage: Joi.number().min(0).max(100).required(),
  status: Joi.string()
    .valid("UNDER_TREATMENT", "RECOVERING", "RETURN_REVIEW", "RECOVERED")
    .required(),
  notes: Joi.string().trim().max(3000).allow(""),
});

const returnApprovalSchema = Joi.object({
  returnApproved: Joi.boolean().required(),
  clearanceProvider: Joi.string().trim().max(200).required(),
  clearanceDate: Joi.date().required(),
  clearanceNotes: Joi.string().trim().max(3000).required(),
});

module.exports = {
  createInjurySchema,
  updateInjurySchema,
  getInjurySchema,
  getPlayerInjurySchema,
  listInjuriesSchema,
  recoveryUpdateSchema,
  returnApprovalSchema,
};
