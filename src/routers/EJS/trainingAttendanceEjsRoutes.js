const express = require("express");
const router = express.Router();

const TrainingAttendanceEjsController = require("../../controllers/EJS/trainingAttendanceEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");
const ValidateEjsMiddleware = require("../../middlewares/EJS/validateEjsMiddleware");
const {
  listSchema,
  sessionIdSchema,
  playerIdSchema,
  markAttendanceSchema,
} = require("../../validations/trainingAttendanceEjsValidation");

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/training/attendance",
  ValidateEjsMiddleware.validate(listSchema),
  TrainingAttendanceEjsController.index,
);

router.get(
  "/training/attendance/sessions",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  TrainingAttendanceEjsController.sessions,
);

router.get(
  "/training/attendance/mark/:sessionId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  ValidateEjsMiddleware.validate(sessionIdSchema),
  TrainingAttendanceEjsController.markForm,
);

router.post(
  "/training/attendance/mark/:sessionId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(markAttendanceSchema),
  TrainingAttendanceEjsController.save,
);

router.get(
  "/training/attendance/session/:sessionId",
  ValidateEjsMiddleware.validate(sessionIdSchema),
  TrainingAttendanceEjsController.sessionReport,
);

router.get(
  "/training/attendance/player/:playerId",
  ValidateEjsMiddleware.validate(playerIdSchema),
  TrainingAttendanceEjsController.playerReport,
);

module.exports = router;
