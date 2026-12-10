const express = require("express");
const router = express.Router();

const Controller = require("../../controllers/EJS/playerInjuryEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Controller.index,
);

router.get(
  "/create",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  Controller.createPage,
);

router.post(
  "/",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  Controller.create,
);

router.get(
  "/:injuryId/edit",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  Controller.editPage,
);

router.post(
  "/:injuryId/update",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  Controller.update,
);

router.post(
  "/:injuryId/recovery",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  Controller.addRecoveryUpdate,
);

router.post(
  "/:injuryId/review",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN"),
  CsrfEjsMiddleware.verifyToken,
  Controller.reviewReturn,
);

router.post(
  "/:injuryId/delete",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  Controller.delete,
);

router.get(
  "/:injuryId",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Controller.details,
);

module.exports = router;
