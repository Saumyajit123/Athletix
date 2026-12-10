const express = require("express");
const router = express.Router();

const MatchController = require("../../controllers/APIs/matchController");

const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");

const {
  createMatchSchema,
  updateMatchSchema,
  matchIdentifierSchema,
  matchListSchema,
  completeMatchSchema,
  changeMatchStatusSchema,
} = require("../../validations/matchValidation");


router.post(
  "/tournament/:tournamentIdentifier/match/create",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(createMatchSchema),
  MatchController.createMatch,
);

router.get(
  "/matches",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(matchListSchema),
  MatchController.getAllMatches,
);

router.get(
  "/match/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(matchIdentifierSchema),
  MatchController.getMatchByIdentifier,
);

router.put(
  "/match/update/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(updateMatchSchema),
  MatchController.updateMatch,
);

router.put(
  "/match/start/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(matchIdentifierSchema),
  MatchController.startMatch,
);

router.put(
  "/match/result/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(completeMatchSchema),
  MatchController.completeMatch,
);

router.put(
  "/match/status/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(changeMatchStatusSchema),
  MatchController.changeMatchStatus,
);

module.exports = router;
