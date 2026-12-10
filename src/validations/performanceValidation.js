const Joi = require("joi");

const identifier = Joi.string()
  .trim()
  .pattern(/^(?:[0-9a-fA-F]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
  .required();

const sportStats = {
  FOOTBALL: Joi.object({
    goals: Joi.number().integer().min(0),
    assists: Joi.number().integer().min(0),
    shots: Joi.number().integer().min(0),
    shotsOnTarget: Joi.number().integer().min(0),
    tackles: Joi.number().integer().min(0),
    interceptions: Joi.number().integer().min(0),
    passes: Joi.number().integer().min(0),
    keyPasses: Joi.number().integer().min(0),
    saves: Joi.number().integer().min(0),
    yellowCards: Joi.number().integer().min(0).max(2),
    redCards: Joi.number().integer().min(0).max(1),
    minutesPlayed: Joi.number().integer().min(0).max(120),
  })
    .min(1)
    .unknown(false),

  CRICKET: Joi.object({
    runs: Joi.number().integer().min(0),
    ballsFaced: Joi.number().integer().min(0),
    fours: Joi.number().integer().min(0),
    sixes: Joi.number().integer().min(0),
    wickets: Joi.number().integer().min(0),
    oversBowled: Joi.number().min(0),
    runsConceded: Joi.number().integer().min(0),
    maidens: Joi.number().integer().min(0),
    catches: Joi.number().integer().min(0),
    stumpings: Joi.number().integer().min(0),
  })
    .min(1)
    .unknown(false),

  BASKETBALL: Joi.object({
    points: Joi.number().integer().min(0),
    rebounds: Joi.number().integer().min(0),
    assists: Joi.number().integer().min(0),
    steals: Joi.number().integer().min(0),
    blocks: Joi.number().integer().min(0),
    turnovers: Joi.number().integer().min(0),
    minutesPlayed: Joi.number().min(0),
  })
    .min(1)
    .unknown(false),

  BADMINTON: Joi.object({
    pointsWon: Joi.number().integer().min(0),
    smashes: Joi.number().integer().min(0),
    aces: Joi.number().integer().min(0),
    netPoints: Joi.number().integer().min(0),
    unforcedErrors: Joi.number().integer().min(0),
  })
    .min(1)
    .unknown(false),

  TENNIS: Joi.object({
    aces: Joi.number().integer().min(0),
    doubleFaults: Joi.number().integer().min(0),
    winners: Joi.number().integer().min(0),
    unforcedErrors: Joi.number().integer().min(0),
    breakPointsWon: Joi.number().integer().min(0),
  })
    .min(1)
    .unknown(false),

  SWIMMING: Joi.object({
    distanceMeters: Joi.number().min(0),
    durationSeconds: Joi.number().min(0),
    laps: Joi.number().integer().min(0),
    personalBest: Joi.boolean(),
  })
    .min(1)
    .unknown(false),

  "RELAY RACE": Joi.object({
    distanceMeters: Joi.number().min(0),
    durationSeconds: Joi.number().min(0),
    splitTimeSeconds: Joi.number().min(0),
    batonExchangeFaults: Joi.number().integer().min(0),
  })
    .min(1)
    .unknown(false),
};

const createPerformanceSchema = {
  body: Joi.object({
    matchId: identifier,

    playerId: identifier,

    teamId: identifier,

    stats: Joi.object().required(),

    rating: Joi.number().min(0).max(10).allow(null),

    remarks: Joi.string().trim().max(1000).allow("", null),
  })
    .required()
    .unknown(false),
};

const updatePerformanceSchema = {
  params: Joi.object({
    identifier,
  }),

  body: Joi.object({
    stats: Joi.object(),

    rating: Joi.number().min(0).max(10).allow(null),

    remarks: Joi.string().trim().max(1000).allow("", null),
  })
    .min(1)
    .required()
    .unknown(false),
};

const performanceIdentifierSchema = {
  params: Joi.object({
    identifier,
  }),
};

const performanceListSchema = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),

    limit: Joi.number().integer().min(1).max(100).default(10),

    player: Joi.string().trim(),

    match: Joi.string().trim(),

    tournament: Joi.string().trim(),

    team: Joi.string().trim(),

    sport: Joi.string().valid(
      "CRICKET",
      "FOOTBALL",
      "BADMINTON",
      "BASKETBALL",
      "TENNIS",
      "SWIMMING",
      "RELAY RACE",
    ),

    sort: Joi.string().valid("newest", "oldest", "rating").default("newest"),
  }).unknown(false),
};

module.exports = {
  sportStats,
  createPerformanceSchema,
  updatePerformanceSchema,
  performanceIdentifierSchema,
  performanceListSchema,
};
