const Joi = require("joi");

const scoreSchema = Joi.number().integer().min(1).max(10).required();

const createDevelopmentSchema = Joi.object({
  playerId: Joi.string().hex().length(24).required(),

  academyId: Joi.string().hex().length(24).allow(null),

  programId: Joi.string().hex().length(24).allow(null),

  teamId: Joi.string().hex().length(24).allow(null),

  sport: Joi.string().trim().uppercase().min(2).max(50).required(),

  assessmentDate: Joi.date().iso(),

  technicalSkills: Joi.object({
    passing: scoreSchema,
    shooting: scoreSchema,
    dribbling: scoreSchema,
    ballControl: scoreSchema,
  }).required(),

  physicalFitness: Joi.object({
    speed: scoreSchema,
    stamina: scoreSchema,
    strength: scoreSchema,
    agility: scoreSchema,
  }).required(),

  tacticalAwareness: Joi.object({
    positioning: scoreSchema,
    decisionMaking: scoreSchema,
    gameAwareness: scoreSchema,
  }).required(),

  mentalStrength: Joi.object({
    focus: scoreSchema,
    confidence: scoreSchema,
    discipline: scoreSchema,
    teamwork: scoreSchema,
  }).required(),

  strengths: Joi.array().items(Joi.string().trim().max(200)).default([]),

  weaknesses: Joi.array().items(Joi.string().trim().max(200)).default([]),

  developmentGoals: Joi.array().items(Joi.string().trim().max(300)).default([]),

  coachRemarks: Joi.string().trim().max(2000).allow("", null),

  recommendations: Joi.array().items(Joi.string().trim().max(300)).default([]),
});

const updateDevelopmentSchema = Joi.object({
  technicalSkills: Joi.object({
    passing: Joi.number().integer().min(1).max(10),
    shooting: Joi.number().integer().min(1).max(10),
    dribbling: Joi.number().integer().min(1).max(10),
    ballControl: Joi.number().integer().min(1).max(10),
  }),

  physicalFitness: Joi.object({
    speed: Joi.number().integer().min(1).max(10),
    stamina: Joi.number().integer().min(1).max(10),
    strength: Joi.number().integer().min(1).max(10),
    agility: Joi.number().integer().min(1).max(10),
  }),

  tacticalAwareness: Joi.object({
    positioning: Joi.number().integer().min(1).max(10),
    decisionMaking: Joi.number().integer().min(1).max(10),
    gameAwareness: Joi.number().integer().min(1).max(10),
  }),

  mentalStrength: Joi.object({
    focus: Joi.number().integer().min(1).max(10),
    confidence: Joi.number().integer().min(1).max(10),
    discipline: Joi.number().integer().min(1).max(10),
    teamwork: Joi.number().integer().min(1).max(10),
  }),

  strengths: Joi.array().items(Joi.string().trim().max(200)),

  weaknesses: Joi.array().items(Joi.string().trim().max(200)),

  developmentGoals: Joi.array().items(Joi.string().trim().max(300)),

  coachRemarks: Joi.string().trim().max(2000).allow("", null),

  recommendations: Joi.array().items(Joi.string().trim().max(300)),

  assessmentDate: Joi.date().iso(),
}).min(1);

const getDevelopmentSchema = Joi.object({
  developmentId: Joi.string().hex().length(24).required(),
});

const getPlayerDevelopmentSchema = Joi.object({
  playerId: Joi.string().hex().length(24).required(),
});

const listDevelopmentSchema = Joi.object({
  playerId: Joi.string().hex().length(24),

  coachId: Joi.string().hex().length(24),

  academyId: Joi.string().hex().length(24),

  programId: Joi.string().hex().length(24),

  teamId: Joi.string().hex().length(24),

  sport: Joi.string().trim().uppercase(),

  fromDate: Joi.date().iso(),

  toDate: Joi.date().iso(),

  page: Joi.number().integer().min(1).default(1),

  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = {
  createDevelopmentSchema,
  updateDevelopmentSchema,
  getDevelopmentSchema,
  getPlayerDevelopmentSchema,
  listDevelopmentSchema,
};
