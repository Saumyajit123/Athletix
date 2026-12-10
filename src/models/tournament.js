const mongoose = require("mongoose");

const tournamentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tournament name is required"],
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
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
      trim: true,
    },

    format: {
      type: String,
      required: true,
      trim: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    registrationDeadline: {
      type: Date,
      required: true,
    },

    rules: {
      type: String,
      trim: true,
    },

    status: {
      type: String,
      enum: [
        "DRAFT",
        "PENDING_APPROVAL",
        "APPROVED",
        "REJECTED",
        "ONGOING",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "DRAFT",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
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

tournamentSchema.index({
  sport: 1,
  status: 1,
});

tournamentSchema.index({
  startDate: 1,
  status: 1,
});

const tournamentModel = mongoose.model("Tournament", tournamentSchema);

module.exports = tournamentModel;
