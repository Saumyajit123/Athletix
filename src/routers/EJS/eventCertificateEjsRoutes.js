const express = require("express");
const router = express.Router();

const EventCertificateEjsController = require("../../controllers/EJS/eventCertificateEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

const allowRoles =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      req.flash("error", "You are not authorized to access this page.");
      return res.redirect("/dashboard");
    }

    next();
  };

router.get(
  "/verify/:certificateId",
  EventCertificateEjsController.verifyCertificate,
);

router.use(AuthEjsMiddleware.protect);
router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/my-certificates",
  allowRoles("PLAYER"),
  EventCertificateEjsController.getMyCertificates,
);

router.get(
  "/",
  allowRoles("ADMIN", "MANAGER"),
  EventCertificateEjsController.getIndex,
);

router.get(
  "/create",
  allowRoles("ADMIN", "MANAGER"),
  EventCertificateEjsController.getCreateForm,
);

router.post(
  "/create",
  allowRoles("ADMIN", "MANAGER"),
  EventCertificateEjsController.createCertificate,
);

router.get(
  "/certificate/:certificateId",
  allowRoles("ADMIN", "MANAGER"),
  EventCertificateEjsController.getDetails,
);

router.post(
  "/certificate/revoke/:certificateId",
  allowRoles("ADMIN", "MANAGER"),
  EventCertificateEjsController.revokeCertificate,
);

module.exports = router;
