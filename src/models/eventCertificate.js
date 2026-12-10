const mongoose = require("mongoose");

const eventCertificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SportsEvent",
      required: true,
    },

    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    academyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Academy",
      required: true,
    },

    sport: {
      type: String,
      required: true,
    },

    certificateType: {
      type: String,
      enum: ["PARTICIPATION", "WINNER", "RUNNER_UP", "SPECIAL_ACHIEVEMENT"],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    recipientName: {
      type: String,
      required: true,
      trim: true,
    },

    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    issueDate: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["ISSUED", "REVOKED"],
      default: "ISSUED",
    },

    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    revocationReason: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

eventCertificateSchema.index(
  {
    eventId: 1,
    playerId: 1,
    certificateType: 1,
  },
  { unique: true },
);

eventCertificateSchema.index({ playerId: 1, issueDate: -1 });
eventCertificateSchema.index({ academyId: 1, status: 1 });

const EventCertificate = mongoose.model(
  "EventCertificate",
  eventCertificateSchema,
);

module.exports = EventCertificate;
