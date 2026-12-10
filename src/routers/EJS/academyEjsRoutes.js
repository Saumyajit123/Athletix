const express = require("express");
const router = express.Router();

const AcademyEjsController = require("../../controllers/EJS/academyEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");
const ValidateEjsMiddleware = require("../../middlewares/EJS/validateEjsMiddleware");

const {
  createSchema,
  updateSchema,
  idSchema,
  listSchema,
  reviewSchema,
} = require("../../validations/academyEjsValidation");

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/academies",
  ValidateEjsMiddleware.validate(listSchema),
  AcademyEjsController.index,
);

router.get(
  "/academies/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  AcademyEjsController.createForm,
);

router.post(
  "/academies/create",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(createSchema, {
    view: "errors/validation",
    title: "Create Academy",
    page: "academies",
  }),
  AcademyEjsController.create,
);

router.get(
  "/academies/:academyId",
  ValidateEjsMiddleware.validate(idSchema),
  AcademyEjsController.details,
);

router.get(
  "/academies/:academyId/edit",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  ValidateEjsMiddleware.validate(idSchema),
  AcademyEjsController.editForm,
);

router.post(
  "/academies/update/:academyId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(updateSchema, {
    view: "errors/validation",
    title: "Update Academy",
    page: "academies",
  }),
  AcademyEjsController.update,
);

router.post(
  "/academies/review/:academyId",
  AuthEjsMiddleware.authorize("ADMIN"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(reviewSchema),
  AcademyEjsController.review,
);

router.post(
  "/academies/delete/:academyId",
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER"),
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(idSchema),
  AcademyEjsController.delete,
);

module.exports = router;
