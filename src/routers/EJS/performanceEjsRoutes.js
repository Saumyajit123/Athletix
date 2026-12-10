const express = require("express");
const router = express.Router();

const PerformanceEjsController = require("../../controllers/EJS/performanceEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(CsrfEjsMiddleware.setToken);

router.get(
  "/",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  PerformanceEjsController.index,
);

router.get(
  "/create",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  PerformanceEjsController.createPage,
);

router.post(
  "/",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  CsrfEjsMiddleware.verifyToken,
  PerformanceEjsController.create,
);

router.get(
  "/:identifier/edit",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  PerformanceEjsController.editPage,
);

router.post(
  "/:identifier/update",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  CsrfEjsMiddleware.verifyToken,
  PerformanceEjsController.update,
);

router.post(
  "/:identifier/delete",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  CsrfEjsMiddleware.verifyToken,
  PerformanceEjsController.delete,
);

router.get(
  "/:identifier",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH", "PLAYER"),
  PerformanceEjsController.details,
);

module.exports = router;
