const mongoose = require("mongoose");

const trainingAttendanceSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TrainingSession",
      required: true,
    },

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

    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["PRESENT", "ABSENT", "LATE", "EXCUSED"],
      required: true,
    },

    checkInTime: {
      type: Date,
      default: null,
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

trainingAttendanceSchema.index({ sessionId: 1, playerId: 1 }, { unique: true });
trainingAttendanceSchema.index({ playerId: 1, programId: 1 });
trainingAttendanceSchema.index({ academyId: 1, sessionId: 1 });
trainingAttendanceSchema.index({ coachId: 1, sessionId: 1 });

const traingAttendanceModel = mongoose.model("TrainingAttendance", trainingAttendanceSchema);

module.exports = traingAttendanceModel;