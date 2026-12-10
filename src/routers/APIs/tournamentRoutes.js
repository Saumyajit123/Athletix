const express = require("express");
const router = express.Router();

const TournamentController = require("../../controllers/APIs/tournamentController");
const Validation = require("../../validations/validation");
const {
  createTournamentSchema,
  updateTournamentSchema,
  getTournamentSchema,
  listTournamentSchema,
} = require("../../validations/tournamentValidation");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const TournamentRegController = require("../../controllers/APIs/tournamentRegController");
const {
  reviewTournamentSchema,
  registerTournamentSchema,
  reviewRegistrationSchema,
  getRegistrationsSchema,
} = require("../../validations/tournamentRegValidation");
const { validate } = require("../../models/user");

router.post(
  "/tournament/create",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(createTournamentSchema),
  TournamentController.createTournament,
);

router.get(
  "/tournaments",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(listTournamentSchema),
  TournamentController.getAllTournaments,
);

router.get(
  "/tournament/:slug",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(getTournamentSchema),
  TournamentController.getTournamentBySlug,
);

router.put(
  "/tournament/update/:tournamentId",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(updateTournamentSchema),
  TournamentController.updateTournament,
);

router.delete(
  "/tournament/delete/:tournamentId",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER"),
  TournamentController.deleteTournament,
);

router.put(
  "/tournament/approval/:tournamentId",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(reviewTournamentSchema),
  TournamentController.reviewTournament,
);

// ========================= Tournament Registation ======================================

router.post(
  "/tournament/register/:tournamentId",
  AuthMiddleware.protect,
  roleMiddleware("PLAYER"),
  Validation.validate(registerTournamentSchema),
  TournamentRegController.registerPlayer,
);

router.get(
  "/tournament/registrations/:tournamentId",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(getRegistrationsSchema),
  TournamentRegController.getRegistrations,
);

router.put(
  "/tournament-registration/review/:registrationId",
  AuthMiddleware.protect,
  roleMiddleware("MANAGER"),
  Validation.validate(reviewRegistrationSchema),
  TournamentRegController.reviewRegistration,
);

module.exports = router;
