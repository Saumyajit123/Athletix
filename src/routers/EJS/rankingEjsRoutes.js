const express = require("express");
const router = express.Router();

const RankingEjsController = require("../../controllers/EJS/rankingEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const ValidateEjsMiddleware = require("../../middlewares/EJS/validateEjsMiddleware");

const {
  rankingQueryEjsSchema,
  rankingPlayerParamsEjsSchema,
} = require("../../validations/rankingEjsValidation");

router.use(AuthEjsMiddleware.protect);

router.get(
  "/rankings",
  ValidateEjsMiddleware.validate(rankingQueryEjsSchema),
  RankingEjsController.index,
);

router.get(
  "/rankings/player/:identifier",
  ValidateEjsMiddleware.validate(rankingPlayerParamsEjsSchema),
  RankingEjsController.details,
);

module.exports = router;
