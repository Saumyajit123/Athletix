const express = require("express");

const TeamAnalyticsController = require("../../controllers/APIs/teamAnalyticsController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  getTeamAnalyticsSchema,
} = require("../../validations/teamAnalyticsValidation");

const router = express.Router();

router.get(
  "/team/analytics/:identifier",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getTeamAnalyticsSchema),
  TeamAnalyticsController.getTeamAnalytics,
);

module.exports = router;
