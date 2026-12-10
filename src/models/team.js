const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    sport: {
      type: String,
      required: [true, "Sports is required"],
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

    description: {
      type: String,
      trim: true,
      default: null,
    },

    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    players: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

teamSchema.index(
  {
    coachId: 1,
    sport: 1,
    slug: 1,
  },
  {
    unique: true,
  },
);

teamSchema.index(
  {
    coachId: 1,
    sport: 1,
    name: 1,
  },
  {
    unique: true,
    collation: {
      locale: "en",
      strength: 2,
    },
  },
);

teamSchema.index({
  managerId: 1,
  sport: 1,
  status: 1,
});

const TeamModel = mongoose.model("Team", teamSchema);

module.exports = TeamModel;
