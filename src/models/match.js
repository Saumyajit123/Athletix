const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      required: [true, "Match name is required"],
      default: null,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    tournamentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tournament",
      required: true,
      index: true,
    },

    teamAId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },

    teamBId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },

    round: {
      type: String,
      required: true,
      trim: true,
    },

    scheduledAt: {
      type: Date,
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

    scoreA: {
      type: Number,
      default: null,
      min: 0,
    },

    scoreB: {
      type: Number,
      default: null,
      min: 0,
    },

    winnerTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
    },

    resultSummary: {
      type: String,
      trim: true,
      default: null,
    },

    statusReason: {
      type: String,
      trim: true,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

matchSchema.index({
  tournamentId: 1,
  status: 1,
  scheduledAt: 1,
});

matchSchema.index({
  teamAId: 1,
  scheduledAt: 1,
});

matchSchema.index({
  teamBId: 1,
  scheduledAt: 1,
});

const MatchModel = mongoose.model("Match", matchSchema);

module.exports = MatchModel;
