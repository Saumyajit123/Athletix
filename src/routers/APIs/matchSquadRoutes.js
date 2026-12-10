const express = require("express");
const router = express.Router();

const MatchSquadController = require("../../controllers/APIs/matchSquadController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  createSquadSchema,
  updateSquadSchema,
  getSquadSchema,
  getMatchAvailabilitySchema,
  squadParamsSchema,
  listSquadsSchema,
} = require("../../validations/matchSquadValidation");

router.get(
  "/match/availability/:matchId/team/:teamId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getMatchAvailabilitySchema),
  MatchSquadController.getMatchAvailability,
);

router.post(
  "/squad/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(createSquadSchema),
  MatchSquadController.createSquad,
);

router.get(
  "/squads",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(listSquadsSchema),
  MatchSquadController.getAllSquads,
);

router.get(
  "/match/squad/:matchId/team/:teamId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getSquadSchema),
  MatchSquadController.getSquad,
);

router.put(
  "/squad/update/:squadId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(squadParamsSchema),
  Validation.validate(updateSquadSchema),
  MatchSquadController.updateSquad,
);

router.put(
  "/squad/submit/:squadId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(squadParamsSchema),
  MatchSquadController.submitSquad,
);

router.put(
  "/squad/lock/:squadId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(squadParamsSchema),
  MatchSquadController.lockSquad,
);

router.delete(
  "/squad/delete/:squadId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(squadParamsSchema),
  MatchSquadController.deleteSquad,
);

module.exports = router;
