const express = require("express");

const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");

const TrainingProgramController = require("../../controllers/APIs/trainingProgramController");

const {
  createProgramSchema,
  updateProgramSchema,
  getProgramSchema,
  listProgramsSchema,
  reviewProgramSchema,
  enrollmentSchema,
  enrollmentReviewSchema,
  getProgramPlayersSchema,
} = require("../../validations/trainingProgramValidation");

const router = express.Router();

router.post(
  "/program/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(createProgramSchema),
  TrainingProgramController.createProgram,
);

router.get(
  "/programs",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(listProgramsSchema),
  TrainingProgramController.getAllPrograms,
);

router.get(
  "/program/:identifier",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getProgramSchema),
  TrainingProgramController.getProgramById,
);

router.put(
  "/program/update/:programId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(updateProgramSchema),
  TrainingProgramController.updateProgram,
);

router.put(
  "/program/review/:programId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN"),
  Validation.validate(reviewProgramSchema),
  TrainingProgramController.reviewProgram,
);

router.delete(
  "/program/delete/:programId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(enrollmentSchema),
  TrainingProgramController.deleteProgram,
);

router.post(
  "/program/enroll/:programId",
  AuthMiddleware.protect,
  RoleMiddleware("PLAYER"),
  Validation.validate(enrollmentSchema),
  TrainingProgramController.enrollPlayer,
);

router.get(
  "/program/players/:programId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(getProgramPlayersSchema),
  TrainingProgramController.getProgramPlayers,
);

router.put(
  "/program/review/:programId/enrollment/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(enrollmentReviewSchema),
  TrainingProgramController.reviewEnrollment,
);

module.exports = router;
