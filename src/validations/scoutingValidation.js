const Joi = require("joi");

class ScoutingValidation {
  static discoverPlayersSchema = Joi.object({
    sport: Joi.string().trim().uppercase(),
    search: Joi.string().trim().allow(""),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
  });

  static createScoutingReportSchema = Joi.object({
    playerId: Joi.string().hex().length(24).required(),

    teamId: Joi.string().hex().length(24).allow(null),

    academyId: Joi.string().hex().length(24).allow(null),

    sport: Joi.string().trim().uppercase().required(),

    position: Joi.string().trim().allow(""),

    currentAbility: Joi.number().min(1).max(10).required(),

    potentialAbility: Joi.number().min(1).max(10).required(),

    strengths: Joi.array().items(Joi.string().trim()).default([]),

    weaknesses: Joi.array().items(Joi.string().trim()).default([]),

    tacticalAssessment: Joi.string().trim().allow(""),

    physicalAssessment: Joi.string().trim().allow(""),

    mentalAssessment: Joi.string().trim().allow(""),

    recommendation: Joi.string()
      .valid(
        "HIGHLY_RECOMMENDED",
        "RECOMMENDED",
        "NEEDS_IMPROVEMENT",
        "NOT_RECOMMENDED",
      )
      .required(),

    recruitmentStatus: Joi.string()
      .valid(
        "IDENTIFIED",
        "UNDER_REVIEW",
        "SHORTLISTED",
        "CONTACTED",
        "TRIAL_INVITED",
        "SIGNED",
        "REJECTED",
        "ARCHIVED",
      )
      .default("IDENTIFIED"),

    notes: Joi.string().trim().allow(""),

    nextAction: Joi.string().trim().allow(""),

    nextReviewDate: Joi.date().allow(null),
  });

  static reportIdSchema = Joi.object({
    reportId: Joi.string().hex().length(24).required(),
  });

  static playerIdSchema = Joi.object({
    playerId: Joi.string().hex().length(24).required(),
  });

  static getAllReportsSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),

    sport: Joi.string().trim().uppercase(),

    recruitmentStatus: Joi.string().valid(
      "IDENTIFIED",
      "UNDER_REVIEW",
      "SHORTLISTED",
      "CONTACTED",
      "TRIAL_INVITED",
      "SIGNED",
      "REJECTED",
      "ARCHIVED",
    ),

    recommendation: Joi.string().valid(
      "HIGHLY_RECOMMENDED",
      "RECOMMENDED",
      "NEEDS_IMPROVEMENT",
      "NOT_RECOMMENDED",
    ),

    playerId: Joi.string().hex().length(24),
  });

  static updateScoutingReportSchema = Joi.object({
    currentAbility: Joi.number().min(1).max(10),
    potentialAbility: Joi.number().min(1).max(10),

    position: Joi.string().trim().allow(""),

    strengths: Joi.array().items(Joi.string().trim()),

    weaknesses: Joi.array().items(Joi.string().trim()),

    tacticalAssessment: Joi.string().trim().allow(""),

    physicalAssessment: Joi.string().trim().allow(""),

    mentalAssessment: Joi.string().trim().allow(""),

    recommendation: Joi.string().valid(
      "HIGHLY_RECOMMENDED",
      "RECOMMENDED",
      "NEEDS_IMPROVEMENT",
      "NOT_RECOMMENDED",
    ),

    recruitmentStatus: Joi.string().valid(
      "IDENTIFIED",
      "UNDER_REVIEW",
      "SHORTLISTED",
      "CONTACTED",
      "TRIAL_INVITED",
      "SIGNED",
      "REJECTED",
      "ARCHIVED",
    ),

    notes: Joi.string().trim().allow(""),

    nextAction: Joi.string().trim().allow(""),

    nextReviewDate: Joi.date().allow(null),

    teamId: Joi.string().hex().length(24).allow(null),

    academyId: Joi.string().hex().length(24).allow(null),
  }).min(1);

  static recruitmentStatusSchema = Joi.object({
    recruitmentStatus: Joi.string()
      .valid(
        "IDENTIFIED",
        "UNDER_REVIEW",
        "SHORTLISTED",
        "CONTACTED",
        "TRIAL_INVITED",
        "SIGNED",
        "REJECTED",
        "ARCHIVED",
      )
      .required(),

    notes: Joi.string().trim().allow(""),
  });
}

module.exports = ScoutingValidation;
