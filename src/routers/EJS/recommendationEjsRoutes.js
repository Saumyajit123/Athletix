const express = require("express");
const router = express.Router();

const RecommendationEjsController = require("../../controllers/EJS/recommendationEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.get(
  "/recommendations",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  CsrfEjsMiddleware.setToken,
  RecommendationEjsController.index,
);

router.get(
  "/recommendations/player/:identifier",
  AuthEjsMiddleware.protect,
  AuthEjsMiddleware.authorize("COACH"),
  CsrfEjsMiddleware.setToken,
  RecommendationEjsController.details,
);

module.exports = router;
