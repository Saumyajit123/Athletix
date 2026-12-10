const express = require("express");

const router = express.Router();

const EventCertificateController = require("../../controllers/APIs/eventCertificateController");
const EventCertificateValidation = require("../../validations/eventCertificateValidation");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");

router.get(
  "/certificate/verify/:certificateId",
  Validation.validate(EventCertificateValidation.certificateId),
  EventCertificateController.verifyCertificate,
);

router.post(
  "/certificate/create",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(EventCertificateValidation.createCertificate),
  EventCertificateController.createCertificate,
);

router.get(
  "/certificates",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(EventCertificateValidation.listCertificates),
  EventCertificateController.getAllCertificates,
);

router.get(
  "/certificate/:certificateId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(EventCertificateValidation.certificateId),
  EventCertificateController.getCertificateById,
);

router.put(
  "/certificate/revoke/:certificateId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER"),
  Validation.validate(EventCertificateValidation.certificateId),
  Validation.validate(EventCertificateValidation.revokeCertificate),
  EventCertificateController.revokeCertificate,
);

router.get(
  "/certificate/player/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "PLAYER"),
  Validation.validate(EventCertificateValidation.playerCertificates),
  EventCertificateController.getPlayerCertificates,
);

router.get(
  "/my-certificate/:certificateId",
  AuthMiddleware.protect,
  RoleMiddleware("PLAYER"),
  Validation.validate(EventCertificateValidation.certificateId),
  EventCertificateController.getCertificateById,
);

module.exports = router;
