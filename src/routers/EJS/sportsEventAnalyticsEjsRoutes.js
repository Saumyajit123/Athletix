const express = require("express");
const router = express.Router();

const SportsEventAnalyticsEjsController = require("../../controllers/EJS/sportsEventAnalyticsEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

router.use(AuthEjsMiddleware.authorize("ADMIN", "MANAGER"));

router.get("/", SportsEventAnalyticsEjsController.getDashboard);

router.get(
  "/event/:eventId",
  SportsEventAnalyticsEjsController.getEventAnalytics,
);

router.get(
  "/academy/:academyId",
  SportsEventAnalyticsEjsController.getAcademyAnalytics,
);

module.exports = router;
