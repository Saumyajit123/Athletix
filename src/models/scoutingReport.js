const mongoose = require("mongoose");

const scoutingReportSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    scoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
    },

    academyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Academy",
      default: null,
    },

    sport: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    position: {
      type: String,
      trim: true,
      default: "",
    },

    currentAbility: {
      type: Number,
      min: 1,
      max: 10,
      required: true,
    },

    potentialAbility: {
      type: Number,
      min: 1,
      max: 10,
      required: true,
    },

    overallRating: {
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

    tacticalAssessment: {
      type: String,
      trim: true,
      default: "",
    },

    physicalAssessment: {
      type: String,
      trim: true,
      default: "",
    },

    mentalAssessment: {
      type: String,
      trim: true,
      default: "",
    },

    recommendation: {
      type: String,
      enum: [
        "HIGHLY_RECOMMENDED",
        "RECOMMENDED",
        "NEEDS_IMPROVEMENT",
        "NOT_RECOMMENDED",
      ],
      required: true,
    },

    recruitmentStatus: {
      type: String,
      enum: [
        "IDENTIFIED",
        "UNDER_REVIEW",
        "SHORTLISTED",
        "CONTACTED",
        "TRIAL_INVITED",
        "SIGNED",
        "REJECTED",
        "ARCHIVED",
      ],
      default: "IDENTIFIED",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    nextAction: {
      type: String,
      trim: true,
      default: "",
    },

    nextReviewDate: {
      type: Date,
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

scoutingReportSchema.index({
  playerId: 1,
  sport: 1,
  scoutId: 1,
});

scoutingReportSchema.index({
  recruitmentStatus: 1,
  recommendation: 1,
});

const scoutingReprtModel = mongoose.model(
  "ScoutingReport",
  scoutingReportSchema,
);

module.exports = scoutingReprtModel;
