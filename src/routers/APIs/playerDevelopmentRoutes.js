const express = require("express");
const router = express.Router();

const PlayerDevelopmentController = require("../../controllers/APIs/playerDevelopmentController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  createDevelopmentSchema,
  updateDevelopmentSchema,
  getDevelopmentSchema,
  getPlayerDevelopmentSchema,
  listDevelopmentSchema,
} = require("../../validations/playerDevelopmentValidation");

router.post(
  "/development/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(createDevelopmentSchema),
  PlayerDevelopmentController.createDevelopment,
);

router.get(
  "/developments",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(listDevelopmentSchema),
  PlayerDevelopmentController.getAllDevelopment,
);

router.get(
  "/development/:developmentId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getDevelopmentSchema),
  PlayerDevelopmentController.getDevelopmentById,
);

router.put(
  "/development/update/:developmentId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(updateDevelopmentSchema),
  PlayerDevelopmentController.updateDevelopment,
);

router.get(
  "/development/history/player/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getPlayerDevelopmentSchema),
  PlayerDevelopmentController.getPlayerDevelopmentHistory,
);

router.get(
  "/development/compare/player/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getPlayerDevelopmentSchema),
  PlayerDevelopmentController.compareDevelopment,
);

router.delete(
  "/development/delete/:developmentId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getDevelopmentSchema),
  PlayerDevelopmentController.deleteDevelopment,
);

module.exports = router;
