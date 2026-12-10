const mongoose = require("mongoose");

const sportsEventSchema = new mongoose.Schema(
  {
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
      required: true,
    },

    eventType: {
      type: String,
      enum: [
        "SPORTS_CAMP",
        "WORKSHOP",
        "FITNESS_CHALLENGE",
        "EXHIBITION",
        "TRIAL",
        "FRIENDLY_MATCH",
        "ACADEMY_EVENT",
      ],
      required: true,
    },

    sport: {
      type: String,
      enum: [
        "FOOTBALL",
        "CRICKET",
        "BASKETBALL",
        "BADMINTON",
        "TENNIS",
        "SWIMMING",
        "ATHLETICS",
        "VOLLEYBALL",
        "OTHER",
      ],
      required: true,
    },

    academyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Academy",
      required: true,
    },

    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    venue: {
      name: {
        type: String,
        required: true,
      },
      address: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      state: String,
      country: {
        type: String,
        default: "India",
      },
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

    maxParticipants: {
      type: Number,
      required: true,
      min: 1,
    },

    registrationFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    ageLimit: {
      minimum: Number,
      maximum: Number,
    },

    eligibility: {
      type: String,
    },

    requirements: [String],

    status: {
      type: String,
      enum: [
        "PENDING",
        "UPCOMING",
        "ONGOING",
        "COMPLETED",
        "CANCELLED",
        "REJECTED",
      ],
      default: "PENDING",
    },

    approvalStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    approvedAt: Date,

    rejectionReason: String,

    totalParticipants: {
      type: Number,
      default: 0,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

sportsEventSchema.index({
  sport: 1,
  status: 1,
  startDate: 1,
});

sportsEventSchema.index({
  academyId: 1,
  isDeleted: 1,
});



const sportsEventModel = mongoose.model("SportsEvent", sportsEventSchema);

module.exports = sportsEventModel;
