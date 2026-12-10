const mongoose = require("mongoose");

const trainingEnrollmentSchema = new mongoose.Schema(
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

    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    sport: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "PENDING",
        "APPROVED",
        "REJECTED",
        "WAITLISTED",
        "WITHDRAWN",
        "COMPLETED",
      ],
      default: "PENDING",
    },

    enrolledAt: {
      type: Date,
      default: Date.now,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: Date,

    rejectionReason: String,
  },
  {
    timestamps: true,
  },
);

trainingEnrollmentSchema.index({ programId: 1, playerId: 1 }, { unique: true });

trainingEnrollmentSchema.index({ playerId: 1 });
trainingEnrollmentSchema.index({ academyId: 1 });
trainingEnrollmentSchema.index({ programId: 1, status: 1 });

const trainingEnrollmentModel = mongoose.model("TrainingEnrollment", trainingEnrollmentSchema);

module.exports = trainingEnrollmentModel;
