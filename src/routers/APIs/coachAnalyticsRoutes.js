const express = require("express");

const CoachAnalyticsController = require("../../controllers/APIs/coachAnalyticsController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  getCoachAnalyticsSchema,
} = require("../../validations/coachAnalyticsValidation");

const router = express.Router();

router.get(
  "/coach/analytics/:identifier",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getCoachAnalyticsSchema),
  CoachAnalyticsController.getCoachAnalytics,
);

module.exports = router;
