const express = require("express");

const TournamentAnalyticsController = require("../../controllers/APIs/tournamentAnalyticsController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  getTournamentAnalyticsSchema,
} = require("../../validations/tournamentAnalyticsValidation");

const router = express.Router();

router.get(
  "/tournament/analytics/:identifier",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getTournamentAnalyticsSchema),
  TournamentAnalyticsController.getTournamentAnalytics,
);

module.exports = router;
