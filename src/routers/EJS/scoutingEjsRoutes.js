const express = require("express");
const router = express.Router();

const ScoutingEjsController = require("../../controllers/EJS/scoutingEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);
router.use(AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"));
router.use(CsrfEjsMiddleware.setToken);

router.get("/", ScoutingEjsController.getIndex);
router.get("/players", ScoutingEjsController.getPlayers);
router.get("/create", ScoutingEjsController.getCreateForm);
router.get("/player/:playerId/history", ScoutingEjsController.getPlayerHistory);

router.get("/report/:reportId", ScoutingEjsController.getDetails);
router.get("/report/:reportId/edit", ScoutingEjsController.getEditForm);

router.post("/report/create", ScoutingEjsController.createReport);
router.post("/report/:reportId/update", ScoutingEjsController.updateReport);
router.post(
  "/report/:reportId/recruitment-status",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  ScoutingEjsController.updateRecruitmentStatus,
);
router.post(
  "/report/:reportId/delete",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  ScoutingEjsController.deleteReport,
);

module.exports = router;
