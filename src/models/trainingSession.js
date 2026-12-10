const mongoose = require("mongoose");

const trainingSessionSchema = new mongoose.Schema(
  {
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TrainingProgram",
      required: true,
    },

    academyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Academy",
      required: true,
    },

    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    sessionTitle: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    objectives: {
      type: [String],
      default: [],
    },

    sessionDate: {
      type: Date,
      required: true,
    },

    startAt: {
      type: Date,
      required: true,
    },

    endAt: {
      type: Date,
      required: true,
    },

    durationMinutes: {
      type: Number,
      required: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED", "POSTPONED"],
      default: "SCHEDULED",
    },

    cancellationReason: {
      type: String,
      default: null,
    },

    postponementReason: {
      type: String,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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

trainingSessionSchema.index({
  programId: 1,
  sessionDate: 1,
});

trainingSessionSchema.index({
  coachId: 1,
  sessionDate: 1,
});

trainingSessionSchema.index({
  academyId: 1,
  sessionDate: 1,
});

const trainingSessionModel = mongoose.model("TrainingSession", trainingSessionSchema);

module.exports = trainingSessionModel;
