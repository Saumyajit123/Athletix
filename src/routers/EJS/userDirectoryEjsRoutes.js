const express = require("express");
const router = express.Router();

const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const UserDirectoryEjsController = require("../../controllers/EJS/userDirectoryEjsController");

router.use(AuthEjsMiddleware.protect);

const getRole = (req) =>
  String(req.user?.role || req.user?.roleName || "").toUpperCase();

const allowRoles =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(getRole(req))) {
      req.flash?.("error", "You are not authorized to access this page.");
      return res.redirect("/dashboard");
    }

    next();
  };

router.get(
  "/managers",
  allowRoles("ADMIN"),
  (req, res, next) => {
    req.params.type = "managers";
    next();
  },
  UserDirectoryEjsController.index,
);

router.get(
  "/coaches",
  allowRoles("ADMIN", "MANAGER"),
  (req, res, next) => {
    req.params.type = "coaches";
    next();
  },
  UserDirectoryEjsController.index,
);

router.get(
  "/players",
  allowRoles("ADMIN", "MANAGER", "COACH"),
  (req, res, next) => {
    req.params.type = "players";
    next();
  },
  UserDirectoryEjsController.index,
);

module.exports = router;
