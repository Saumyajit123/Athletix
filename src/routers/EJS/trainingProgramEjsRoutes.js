const express = require("express");
const router = express.Router();

const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

const TrainingProgramEjsController = require("../../controllers/EJS/trainingProgramEjsController");

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

// All four roles can browse approved programs according to service permissions.
router.get(
  "/training/programs",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  TrainingProgramEjsController.index,
);

// Admin and Manager can create programs.
router.get(
  "/training/programs/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  TrainingProgramEjsController.createForm,
);

router.post(
  "/training/programs/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  TrainingProgramEjsController.create,
);

// Program details.
router.get(
  "/training/programs/:identifier",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  TrainingProgramEjsController.details,
);

// Admin approves or rejects a program.
router.post(
  "/training/programs/:programId/review",
  AuthEjsMiddleware.authorize("ADMIN"),
  CsrfEjsMiddleware.verifyToken,
  TrainingProgramEjsController.review,
);

// Player enrollment.
router.post(
  "/training/programs/:programId/enroll",
  AuthEjsMiddleware.authorize("PLAYER"),
  CsrfEjsMiddleware.verifyToken,
  TrainingProgramEjsController.enroll,
);

// Manager/Admin reviews enrollment requests.
router.post(
  "/training/programs/:programId/enrollments/:playerId/review",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  TrainingProgramEjsController.reviewEnrollment,
);

// Admin/Manager deletes programs.
router.post(
  "/training/programs/:programId/delete",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  TrainingProgramEjsController.delete,
);

module.exports = router;
