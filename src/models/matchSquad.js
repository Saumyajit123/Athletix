const mongoose = require("mongoose");

const squadPlayerSchema = new mongoose.Schema(
  {
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    position: {
      type: String,
      trim: true,
      default: "",
    },

    isStarting: {
      type: Boolean,
      default: false,
    },

    isCaptain: {
      type: Boolean,
      default: false,
    },

    jerseyNumber: {
      type: Number,
      min: 1,
      default: null,
    },

    selectionNotes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

const matchSquadSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },

    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },

    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    sport: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    players: {
      type: [squadPlayerSchema],
      default: [],
    },

    squadStatus: {
      type: String,
      enum: ["DRAFT", "SUBMITTED", "LOCKED"],
      default: "DRAFT",
    },

    squadNotes: {
      type: String,
      trim: true,
      default: "",
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    lockedAt: {
      type: Date,
      default: null,
    },

    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

matchSquadSchema.index({ matchId: 1, teamId: 1 }, { unique: true });

matchSquadSchema.index({ teamId: 1, squadStatus: 1 });

module.exports = mongoose.model("MatchSquad", matchSquadSchema);
