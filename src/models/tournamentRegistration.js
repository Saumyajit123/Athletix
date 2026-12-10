const mongoose = require("mongoose");

const tournamentRegSchema = new mongoose.Schema(
  {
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

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "WAITLISTED"],
      default: "PENDING",
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewNote: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

tournamentRegSchema.index({ tournamentId: 1, playerId: 1 }, { unique: true });

tournamentRegSchema.index({
  tournamentId: 1,
  status: 1,
});

const tournamentRegModel = mongoose.model(
  "TournamentRegistration",
  tournamentRegSchema,
);

module.exports = tournamentRegModel;
