const mongoose = require("mongoose");

const eventRegistrationSchema = new mongoose.Schema(
  {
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

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "WAITLISTED", "CANCELLED"],
      default: "PENDING",
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: Date,

    rejectionReason: String,

    notes: String,

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

eventRegistrationSchema.index({ eventId: 1, playerId: 1 }, { unique: true });

eventRegistrationSchema.index({
  eventId: 1,
  status: 1,
});

const eventRegistrationModel = mongoose.model(
  "EventRegistration",
  eventRegistrationSchema,
);

module.exports = eventRegistrationModel;
