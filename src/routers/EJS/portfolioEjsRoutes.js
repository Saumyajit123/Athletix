const express = require("express");
const router = express.Router();

const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const PortfolioEjsController = require("../../controllers/EJS/portfolioEjsController");

router.get(
  "/portfolio",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("PLAYER"),
  PortfolioEjsController.index,
);

module.exports = router;
