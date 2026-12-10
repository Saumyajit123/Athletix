const mongoose = require("mongoose");

const playerDevelopmentSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    academyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Academy",
      default: null,
    },

    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TrainingProgram",
      default: null,
    },

    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
    },

    sport: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    assessmentDate: {
      type: Date,
      default: Date.now,
    },

    technicalSkills: {
      passing: { type: Number, min: 1, max: 10, required: true },
      shooting: { type: Number, min: 1, max: 10, required: true },
      dribbling: { type: Number, min: 1, max: 10, required: true },
      ballControl: { type: Number, min: 1, max: 10, required: true },
    },

    physicalFitness: {
      speed: { type: Number, min: 1, max: 10, required: true },
      stamina: { type: Number, min: 1, max: 10, required: true },
      strength: { type: Number, min: 1, max: 10, required: true },
      agility: { type: Number, min: 1, max: 10, required: true },
    },

    tacticalAwareness: {
      positioning: { type: Number, min: 1, max: 10, required: true },
      decisionMaking: { type: Number, min: 1, max: 10, required: true },
      gameAwareness: { type: Number, min: 1, max: 10, required: true },
    },

    mentalStrength: {
      focus: { type: Number, min: 1, max: 10, required: true },
      confidence: { type: Number, min: 1, max: 10, required: true },
      discipline: { type: Number, min: 1, max: 10, required: true },
      teamwork: { type: Number, min: 1, max: 10, required: true },
    },

    overallScore: {
      type: Number,
      min: 1,
      max: 10,
      default: 0,
    },

    strengths: {
      type: [String],
      default: [],
    },

    weaknesses: {
      type: [String],
      default: [],
    },

    developmentGoals: {
      type: [String],
      default: [],
    },

    coachRemarks: {
      type: String,
      trim: true,
      default: "",
    },

    recommendations: {
      type: [String],
      default: [],
    },

    assessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

playerDevelopmentSchema.index({
  playerId: 1,
  assessmentDate: -1,
});

playerDevelopmentSchema.index({
  coachId: 1,
  playerId: 1,
});

playerDevelopmentSchema.index({
  academyId: 1,
  assessmentDate: -1,
});

const playerDevelopmentModel = mongoose.model(
  "PlayerDevelopment",
  playerDevelopmentSchema,
);

module.exports = playerDevelopmentModel;
