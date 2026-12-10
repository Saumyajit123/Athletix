const express = require("express");
const router = express.Router();

const MatchAnalyticsEjsController = require("../../controllers/EJS/matchAnalyticsEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);

router.use(AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"));

router.use(CsrfEjsMiddleware.setToken);

router.get("/", MatchAnalyticsEjsController.getIndex);
router.get("/head-to-head", MatchAnalyticsEjsController.getHeadToHead);
router.get("/team/:teamId", MatchAnalyticsEjsController.getTeam);
router.get("/match/:identifier", MatchAnalyticsEjsController.getMatch);

module.exports = router;
