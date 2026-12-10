const express = require("express");
const router = express.Router();

const ScoutingController = require("../../controllers/APIs/scoutingController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const ScoutingValidation = require("../../validations/scoutingValidation");

router.get(
  "/players/discover",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(ScoutingValidation.discoverPlayersSchema),
  ScoutingController.discoverPlayers,
);

router.post(
  "/report/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(ScoutingValidation.createScoutingReportSchema),
  ScoutingController.createScoutingReport,
);

router.get(
  "/reports",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(ScoutingValidation.getAllReportsSchema),
  ScoutingController.getAllScoutingReports,
);

router.get(
  "/player/history/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(ScoutingValidation.playerIdSchema),
  ScoutingController.getPlayerScoutingHistory,
);

router.get(
  "/report/:reportId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(ScoutingValidation.reportIdSchema),
  ScoutingController.getScoutingReportById,
);

router.put(
  "/report/update/:reportId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(ScoutingValidation.reportIdSchema),
  Validation.validate(ScoutingValidation.updateScoutingReportSchema),
  ScoutingController.updateScoutingReport,
);

router.put(
  "/report/recruitment-status/:reportId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(ScoutingValidation.reportIdSchema),
  Validation.validate(ScoutingValidation.recruitmentStatusSchema),
  ScoutingController.updateRecruitmentStatus,
);

router.delete(
  "/report/delete/:reportId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(ScoutingValidation.reportIdSchema),
  ScoutingController.deleteScoutingReport,
);

module.exports = router;
