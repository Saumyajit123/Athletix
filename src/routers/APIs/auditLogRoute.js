const express = require("express");
const router = express.Router();

const AuditLogController = require("../../controllers/APIs/auditLogController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  auditLogListSchema,
  auditLogIdentifierSchema,
} = require("../../validations/auditLogValidation");

router.get(
  "/audit-logs",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN"),
  Validation.validate(auditLogListSchema),
  AuditLogController.getAllAuditLogs,
);

router.get(
  "/audit-logs/:identifier",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN"),
  Validation.validate(auditLogIdentifierSchema),
  AuditLogController.getAuditLogById,
);

router.get(
  "/audit-logs//my-activity",
  AuthMiddleware.protect,
  Validation.validate(auditLogListSchema),
  AuditLogController.getMyActivity,
);

module.exports = router;
