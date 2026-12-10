const mongoose = require("mongoose");

const performanceSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
      index: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    tournamentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tournament",
      required: true,
      index: true,
    },

    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },

    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    sport: {
      type: String,
      required: true,
      enum: [
        "CRICKET",
        "FOOTBALL",
        "BADMINTON",
        "BASKETBALL",
        "TENNIS",
        "SWIMMING",
        "RELAY RACE",
      ],
    },

    stats: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      default: {},
    },

    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },

    remarks: {
      type: String,
      trim: true,
      default: null,
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

performanceSchema.index(
  {
    matchId: 1,
    playerId: 1,
  },
  {
    unique: true,
  },
);

performanceSchema.index({
  tournamentId: 1,
  playerId: 1,
});

performanceSchema.index({
  teamId: 1,
  matchId: 1,
});

performanceSchema.index({
  coachId: 1,
  createdAt: -1,
});

const performanceModel = mongoose.model("Performance", performanceSchema);

module.exports = performanceModel;
