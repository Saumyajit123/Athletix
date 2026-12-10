const express = require("express");
const router = express.Router();

const PerformanceController = require("../../controllers/APIs/performanceController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  createPerformanceSchema,
  updatePerformanceSchema,
  performanceIdentifierSchema,
  performanceListSchema,
} = require("../../validations/performanceValidation");

router.post(
  "/performance/create",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(createPerformanceSchema),
  PerformanceController.createPerformance,
);

router.get(
  "/performances",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(performanceListSchema),
  PerformanceController.getAllPerformances,
);

router.get(
  "/performance/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(performanceIdentifierSchema),
  PerformanceController.getSinglePerformance,
);

router.put(
  "/performance/update/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(updatePerformanceSchema),
  PerformanceController.updatePerformance,
);

router.delete(
  "/performance/delete/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("COACH"),
  Validation.validate(performanceIdentifierSchema),
  PerformanceController.deletePerformance,
);


module.exports = router;