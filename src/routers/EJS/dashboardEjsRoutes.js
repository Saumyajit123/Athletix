const express = require("express");
const router = express.Router();

const DashboardEjsController = require("../../controllers/EJS/dashboardEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.get(
  "/dashboard",
  AuthEjsMiddleware.protect,
  CsrfEjsMiddleware.setToken,
  DashboardEjsController.dashboard,
);

router.get(
  "/dashboard/admin",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN"),
  CsrfEjsMiddleware.setToken,
  DashboardEjsController.adminDashboard,
);

router.get(
  "/dashboard/manager",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("MANAGER"),
  CsrfEjsMiddleware.setToken,
  DashboardEjsController.managerDashboard,
);

router.get(
  "/dashboard/coach",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  CsrfEjsMiddleware.setToken,
  DashboardEjsController.coachDashboard,
);

router.get(
  "/dashboard/player",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("PLAYER"),
  CsrfEjsMiddleware.setToken,
  DashboardEjsController.playerDashboard,
);

module.exports = router;
