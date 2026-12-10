const express = require("express");
const router = express.Router();

const MatchAnalyticsController = require("../../controllers/APIs/matchAnalyticsController");
const Validation = require("../../validations/validation");
const MatchAnalyticsValidation = require("../../validations/matchAnalyticsValidation");


router.get(
  "/match/analytics/:matchId",
  Validation.validate(MatchAnalyticsValidation.matchParamsSchema),
  MatchAnalyticsController.getMatchAnalytics,
);

router.get(
  "/match/summary/:matchId",
  Validation.validate(MatchAnalyticsValidation.matchParamsSchema),
  MatchAnalyticsController.getMatchSummary,
);

router.get(
  "/match/players/:matchId",
  Validation.validate(MatchAnalyticsValidation.matchParamsSchema),
  MatchAnalyticsController.getMatchPlayers,
);

router.get(
  "/team/match-history/:teamId",
  Validation.validate(MatchAnalyticsValidation.teamParamsSchema),
  MatchAnalyticsController.getTeamMatchHistory,
);


router.get(
  "/team/statistics/:teamId",
  Validation.validate(MatchAnalyticsValidation.teamParamsSchema),
  MatchAnalyticsController.getTeamStatistics,
);

router.get(
  "/head-to-head/:teamAId/:teamBId",
  Validation.validate(MatchAnalyticsValidation.headToHeadSchema),
  MatchAnalyticsController.getHeadToHead,
);

module.exports = router;
