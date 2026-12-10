const express = require('express');
const router = express.Router();

const RankingController = require("../../controllers/APIs/rankingController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
   rankingQuerySchema,
  topPlayersQuerySchema,
  playerRankingIdentifierSchema,
  tournamentRankingSchema,
  sportRankingSchema, 
} = require("../../validations/rankingValidation");

router.get(
  "/rankings",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(rankingQuerySchema),
  RankingController.getRankings,
);

router.get(
  "/rankings/top-players",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(topPlayersQuerySchema),
  RankingController.getTopPlayers,
);

router.get(
  "/rankings/player/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(playerRankingIdentifierSchema),
  RankingController.getPlayerStatistics,
);

router.get(
  "/rankings/tournament/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(tournamentRankingSchema),
  RankingController.getTournamentRankings,
);

router.get(
  "/rankings/sport/:sport",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(sportRankingSchema),
  RankingController.getSportRankings,
);

module.exports = router;