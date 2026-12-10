const express = require("express");
const router = express.Router();

const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const ReportEjsController = require("../../controllers/EJS/reportEjsController");

router.get(
  "/reports",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("ADMIN"),
  ReportEjsController.index,
);

module.exports = router;
