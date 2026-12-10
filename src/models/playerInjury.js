const mongoose = require("mongoose");

const recoveryUpdateSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      default: Date.now,
    },
    progressPercentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ["UNDER_TREATMENT", "RECOVERING", "RETURN_REVIEW", "RECOVERED"],
    },
    notes: {
      type: String,
      trim: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

const playerInjurySchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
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

    injuryType: {
      type: String,
      required: true,
      trim: true,
    },

    bodyPart: {
      type: String,
      required: true,
      trim: true,
    },

    severity: {
      type: String,
      enum: ["MILD", "MODERATE", "SEVERE", "CRITICAL"],
      required: true,
    },

    description: {
      type: String,
      trim: true,
      required: true,
    },

    injuryDate: {
      type: Date,
      required: true,
    },

    expectedRecoveryDate: {
      type: Date,
      default: null,
    },

    actualRecoveryDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: [
        "REPORTED",
        "UNDER_TREATMENT",
        "RECOVERING",
        "RETURN_REVIEW",
        "RECOVERED",
        "CHRONIC",
        "CANCELLED",
      ],
      default: "REPORTED",
    },

    progressPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    treatmentPlan: {
      type: String,
      trim: true,
      default: "",
    },

    medicalNotes: {
      type: String,
      trim: true,
      default: "",
    },

    recoveryUpdates: [recoveryUpdateSchema],

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    clearanceRequired: {
      type: Boolean,
      default: true,
    },

    returnApproved: {
      type: Boolean,
      default: false,
    },

    clearanceBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    clearanceProvider: {
      type: String,
      trim: true,
      default: "",
    },

    clearanceDate: {
      type: Date,
      default: null,
    },

    clearanceNotes: {
      type: String,
      trim: true,
      default: "",
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

playerInjurySchema.index({
  playerId: 1,
  injuryDate: -1,
});

playerInjurySchema.index({
  academyId: 1,
  status: 1,
});

module.exports = mongoose.model("PlayerInjury", playerInjurySchema);
