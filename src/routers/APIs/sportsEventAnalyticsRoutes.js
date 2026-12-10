const express = require("express");
const router = express.Router();

const SportsEventAnalyticsController = require("../../controllers/APIs/sportsEventAnalyticsController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const AnalyticsValidation = require("../../validations/sportsEventAnalyticsValidation");


router.get(
  "/overview",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.overviewSchema),
  SportsEventAnalyticsController.getOverview,
);


router.get(
  "/sports/analytics",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.sportAnalyticsSchema),
  SportsEventAnalyticsController.getSportAnalytics,
);

router.get(
  "/event-types",
 AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.eventTypeAnalyticsSchema),
  SportsEventAnalyticsController.getEventTypeAnalytics,
);

router.get(
  "/popular-events",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.popularEventsSchema),
  SportsEventAnalyticsController.getPopularEvents,
);

router.get(
  "/registration-trends/analytics",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.registrationTrendsSchema),
  SportsEventAnalyticsController.getRegistrationTrends,
);

router.get(
  "/revenue/analytics",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.revenueAnalyticsSchema),
  SportsEventAnalyticsController.getRevenueAnalytics,
);

router.get(
  "/event/analytics/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.eventAnalyticsSchema),
  SportsEventAnalyticsController.getSingleEventAnalytics,
);

router.get(
  "/academy/analytics/:academyId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(AnalyticsValidation.academyAnalyticsSchema),
  SportsEventAnalyticsController.getAcademyAnalytics,
);

module.exports = router;
