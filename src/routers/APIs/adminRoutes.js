const express = require("express");

const AdminController = require("../../controllers/APIs/adminController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const roleMiddleware = require("../../middlewares/roleMiddleware");

const router = express.Router();

router.use(AuthMiddleware.protect, roleMiddleware("ADMIN"));

router.get("/pending-managers", AdminController.getPendingManagers);

router.put("/review-manager/:managerId", AdminController.reviewManager);

router.get("/approved-managers", AdminController.getApprovedManagers);

router.get("/unassigned-users", AdminController.getUnassignedUsers);

router.put("/assign-manager/:userId", AdminController.assignManager);

module.exports = router;
