const express = require("express");

const router = express.Router();

const TrainingSessionController = require("../../controllers/APIs/trainingSessionController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  createSessionSchema,
  updateSessionSchema,
  listSessionsSchema,
  updateStatusSchema,
} = require("../../validations/trainingSessionValidation");

router.post(
  "/session/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(createSessionSchema),
  TrainingSessionController.createSession,
);

router.get(
  "/sessions",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(listSessionsSchema),
  TrainingSessionController.getAllSessions,
);

router.get(
  "/session/:sessionId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  TrainingSessionController.getSessionById,
);

router.put(
  "/session/update/:sessionId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(updateSessionSchema),
  TrainingSessionController.updateSession,
);

router.put(
  "/session/status/:sessionId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(updateStatusSchema),
  TrainingSessionController.updateSessionStatus,
);

router.delete(
  "/session/delete/:sessionId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  TrainingSessionController.deleteSession,
);

module.exports = router;
