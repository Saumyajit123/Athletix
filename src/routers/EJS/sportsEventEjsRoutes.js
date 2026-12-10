const express = require("express");
const router = express.Router();

const SportsEventEjsController = require("../../controllers/EJS/sportsEventEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  SportsEventEjsController.getDashboard,
);

router.get(
  "/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.getCreateForm,
);

router.post(
  "/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.createEvent,
);

router.get(
  "/edit/:eventId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.getEditForm,
);

router.post(
  "/update/:eventId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.updateEvent,
);

router.get(
  "/event/:eventId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  SportsEventEjsController.getEventDetails,
);

router.post(
  "/event/:eventId/review",
  AuthEjsMiddleware.authorize("ADMIN"),
  SportsEventEjsController.reviewEvent,
);

router.post(
  "/event/:eventId/delete",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.deleteEvent,
);

router.get(
  "/event/:eventId/participants",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.getParticipants,
);

router.post(
  "/event/:eventId/register",
  AuthEjsMiddleware.authorize("PLAYER"),
  SportsEventEjsController.registerPlayer,
);

router.post(
  "/event/:eventId/cancel-registration",
  AuthEjsMiddleware.authorize("PLAYER"),
  SportsEventEjsController.cancelRegistration,
);

router.post(
  "/event/:eventId/participants/:playerId/review",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  SportsEventEjsController.reviewRegistration,
);

router.get(
  "/my-registrations",
  AuthEjsMiddleware.authorize("PLAYER"),
  SportsEventEjsController.getMyRegistrations,
);

module.exports = router;
