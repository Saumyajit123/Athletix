const express = require("express");

const router = express.Router();

const DashboardController = require("../../controllers/APIs/dashboardController");

const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");

router.get(
  "/dashboard/admin",
  AuthMiddleware.protect,
  roleMiddleware("ADMIN"),
  DashboardController.getAdminDashboard,
);

module.exports = router;
