const express = require("express");
const router = express.Router();

const RecommendationController = require("../../controllers/APIs/recommendationController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  getPlayersSchema,
  topTalentSchema,
  playerIdentifierSchema,
  suggestedPlayersSchema,
} = require("../../validations/recommendationValidation");

router.get(
  "/recommendation/players",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(getPlayersSchema),
  RecommendationController.getPlayers,
);

router.get(
  "/recommendation/top-talent",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(topTalentSchema),
  RecommendationController.getTopTalent,
);

router.get(
  "/recommendation/player/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(playerIdentifierSchema),
  RecommendationController.getPlayerTalentProfile,
);

router.get(
  "/recommendation/suggested/:teamId",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(suggestedPlayersSchema),
  RecommendationController.suggestionPlayerForTeam,
);

module.exports = router;
