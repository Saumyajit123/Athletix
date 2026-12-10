const express = require("express");
const router = express.Router();

const TeamController = require("../../controllers/APIs/teamController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  createTeamSchema,
  updateTeamSchema,
  teamIdentifierSchema,
  addPlayersSchema,
  removePlayerSchema,
  getTeamsSchema,
} = require("../../validations/teamValidation");

router.post(
  "/team/create",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(createTeamSchema),
  TeamController.createTeam,
);

router.get(
  "/teams",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getTeamsSchema),
  TeamController.getAllTeams,
);

router.get(
  "/team/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(teamIdentifierSchema),
  TeamController.getTeamBySlugId,
);

router.put(
  "/team/update/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER", "COACH"),
  Validation.validate(updateTeamSchema),
  TeamController.updateTeam,
);

router.put(
  "/team/addplayer/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("COACH", "MANAGER"),
  Validation.validate(addPlayersSchema),
  TeamController.addPlayers,
);

router.delete(
  "/team/removeplayer/:identifier/:playerId",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(removePlayerSchema),
  TeamController.removePlayer
);

router.delete(
  "/team/delete/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "COACH"),
  Validation.validate(teamIdentifierSchema),
  TeamController.deleteTeam
);

module.exports = router;
