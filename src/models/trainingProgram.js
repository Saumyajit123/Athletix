const mongoose = require("mongoose");

const trainingProgramSchema = new mongoose.Schema(
  {
    academyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Academy",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    sport: {
      type: String,
      required: true,
      enum: [
        "FOOTBALL",
        "CRICKET",
        "BASKETBALL",
        "BADMINTON",
        "TENNIS",
        "SWIMMING",
        "RELAY RACE",
      ],
    },

    level: {
      type: String,
      enum: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
      required: true,
    },

    coachIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    trainingDays: {
      type: [String],
      enum: [
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
        "SUNDAY",
      ],
      required: true,
    },

    sessionsPerWeek: {
      type: Number,
      min: 1,
      required: true,
    },

    sessionDurationMinutes: {
      type: Number,
      min: 15,
      required: true,
    },

    maxEnrollment: {
      type: Number,
      min: 1,
      required: true,
    },

    fees: {
      type: Number,
      min: 0,
      default: 0,
    },

    venue: {
      type: String,
      trim: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "ACTIVE", "COMPLETED", "CANCELLED", "REJECTED"],
      default: "PENDING",
    },

    approvalStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    approvedAt: Date,

    rejectionReason: String,

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

trainingProgramSchema.index({ academyId: 1 });
trainingProgramSchema.index({ sport: 1, level: 1 });
trainingProgramSchema.index({ status: 1 });
trainingProgramSchema.index({ startDate: 1, endDate: 1 });

const traningProgramModel = mongoose.model("TrainingProgram", trainingProgramSchema);

module.exports = traningProgramModel;
