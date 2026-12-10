const express = require("express");
const router = express.Router();

const Controller = require("../../controllers/EJS/playerDevelopmentEjsController");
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
  "/history/:playerId",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Controller.history,
);

router.get(
  "/compare/:playerId",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Controller.compare,
);

router.get(
  "/:developmentId/edit",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  Controller.editPage,
);

router.post(
  "/:developmentId/update",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  Controller.update,
);

router.post(
  "/:developmentId/delete",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"),
  CsrfEjsMiddleware.verifyToken,
  Controller.delete,
);

router.get(
  "/:developmentId",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Controller.details,
);

module.exports = router;
