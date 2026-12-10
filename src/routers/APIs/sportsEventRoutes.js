const express = require("express");
const router = express.Router();

const SportsEventController = require("../../controllers/APIs/sportsEventController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const SportsEventValidation = require("../../validations/sportsEventValidation");

router.post(
  "/event/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(SportsEventValidation.createEventSchema),
  SportsEventController.createEvent,
);

router.get(
  "/events",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(SportsEventValidation.listEventsSchema),
  SportsEventController.getAllEvents,
);

router.get(
  "/event/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  SportsEventController.getEventById,
);

router.put(
  "/event/update/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  Validation.validate(SportsEventValidation.updateEventSchema),
  SportsEventController.updateEvent,
);

router.put(
  "/event/review/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  Validation.validate(SportsEventValidation.reviewEventSchema),
  SportsEventController.reviewEvent,
);

router.delete(
  "/event/delete/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  SportsEventController.deleteEvent,
);

router.post(
  "/event/register/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("PLAYER"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  Validation.validate(SportsEventValidation.registerEventSchema),
  SportsEventController.registerPlayer,
);

router.put(
  "/event/review/:eventId/registration/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(SportsEventValidation.registrationIdSchema),
  Validation.validate(SportsEventValidation.reviewRegistrationSchema),
  SportsEventController.reviewRegistration,
);

router.get(
  "/event/participants/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  Validation.validate(SportsEventValidation.listParticipantsSchema),
  SportsEventController.getParticipants,
);

router.put(
  "/event/cancel-registration/:eventId",
  AuthMiddleware.protect,
  RoleMiddleware("PLAYER"),
  Validation.validate(SportsEventValidation.eventIdSchema),
  SportsEventController.cancelRegistration,
);

module.exports = router;
