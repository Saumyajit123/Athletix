const express = require("express");

const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const PlayerAnalyticsController = require("../../controllers/APIs/playerAnalyticsController");
const {
  getPlayerAnalyticsSchema,
} = require("../../validations/playerAnalyticsValidation");

const router = express.Router();

router.get(
  "/player/analytics/:identifier",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getPlayerAnalyticsSchema),
  PlayerAnalyticsController.getPlayerAnalytics,
);

module.exports = router;
