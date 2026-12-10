const express = require("express");
const router = express.Router();

const TrainingAttendanceController = require("../../controllers/APIs/trainingAttendanceController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  markAttendanceSchema,
  updateAttendanceSchema,
  getAttendanceSchema,
  attendanceIdSchema,
  sessionIdSchema,
  playerAttendanceSchema,
} = require("../../validations/trainingAttendanceValidation");


router.post(
  "/attendance/mark",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(markAttendanceSchema),
  TrainingAttendanceController.markAttendance,
);


router.get(
  "/attendances",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getAttendanceSchema),
  TrainingAttendanceController.getAllAttendance,
);

router.get(
  "/attendance/player/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(playerAttendanceSchema),
  TrainingAttendanceController.getPlayerAttendance,
);

router.get(
  "/attendance/session/:sessionId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(sessionIdSchema),
  TrainingAttendanceController.getSessionAttendanceReport,
);

router.put(
  "/attendance/update/:attendanceId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(updateAttendanceSchema),
  TrainingAttendanceController.updateAttendance,
);

module.exports = router;
