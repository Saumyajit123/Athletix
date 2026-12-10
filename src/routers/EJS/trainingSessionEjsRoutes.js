const express = require("express");
const router = express.Router();

const TrainingSessionEjsController = require("../../controllers/EJS/trainingSessionEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");
const ValidateEjsMiddleware = require("../../middlewares/EJS/validateEjsMiddleware");

const {
  createSchema,
  updateSchema,
  idSchema,
  listSchema,
  statusSchema,
} = require("../../validations/trainingSessionEjsValidation");

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/training/sessions",
  ValidateEjsMiddleware.validate(listSchema),
  TrainingSessionEjsController.index,
);

router.get(
  "/training/sessions/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  TrainingSessionEjsController.createForm,
);

router.post(
  "/training/sessions/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(createSchema),
  TrainingSessionEjsController.create,
);

router.get(
  "/training/sessions/:sessionId/edit",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  ValidateEjsMiddleware.validate(idSchema),
  TrainingSessionEjsController.editForm,
);

router.post(
  "/training/sessions/update/:sessionId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(updateSchema),
  TrainingSessionEjsController.update,
);

router.post(
  "/training/sessions/status/:sessionId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(statusSchema),
  TrainingSessionEjsController.updateStatus,
);

router.post(
  "/training/sessions/delete/:sessionId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(idSchema),
  TrainingSessionEjsController.delete,
);

router.get(
  "/training/sessions/:sessionId",
  ValidateEjsMiddleware.validate(idSchema),
  TrainingSessionEjsController.details,
);

module.exports = router;
