const express = require("express");

const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const AcademyController = require("../../controllers/APIs/academyController");
const {
  createAcademySchema,
  updateAcademySchema,
  getAcademySchema,
  reviewAcademySchema,
  listAcademiesSchema,
} = require("../../validations/academyValidation");

const router = express.Router();

router.post(
  "/academy/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(createAcademySchema),
  AcademyController.createAcademy,
);

router.get(
  "/academies",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(listAcademiesSchema),
  AcademyController.getAllAcademies,
);

router.get(
  "/academy/:academyId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getAcademySchema),
  AcademyController.getAcademyById,
);

router.put(
  "/academy/update/:academyId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(updateAcademySchema),
  AcademyController.updateAcademy,
);

router.put(
  "/academy/review/:academyId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN"),
  Validation.validate(reviewAcademySchema),
  AcademyController.reviewAcademy,
);

router.delete(
  "/academy/delete/:academyId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(getAcademySchema),
  AcademyController.deleteAcademy,
);

module.exports = router;
