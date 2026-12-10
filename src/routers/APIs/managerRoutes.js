const express = require("express");

const ManagerController = require("../../controllers/APIs/managerController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");

const router = express.Router();

router.use(AuthMiddleware.protect, roleMiddleware("MANAGER"));

router.get("/pending-users", ManagerController.getPendingUsers);

router.get("/assigned-users", ManagerController.getAllAssignedUsers);

router.put("/review-user/:userId", ManagerController.reviewUser);

router.get("/coaches", ManagerController.getApprovedCoaches);

router.get("/players", ManagerController.getApprovedPlayers);

module.exports = router;
