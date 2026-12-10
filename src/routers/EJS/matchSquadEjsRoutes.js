const express = require("express");
const router = express.Router();

const MatchSquadEjsController = require("../../controllers/EJS/matchSquadEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);
router.use(AuthEjsMiddleware.authorize("ADMIN", "MANAGER", "COACH"));
router.use(CsrfEjsMiddleware.setToken);

router.get("/", MatchSquadEjsController.index);

router.get("/create", MatchSquadEjsController.createPage);

router.post("/", CsrfEjsMiddleware.verifyToken, MatchSquadEjsController.create);

router.get(
  "/availability/:matchId/:teamId",
  MatchSquadEjsController.availability,
);

router.get("/:squadId/edit", MatchSquadEjsController.editPage);

router.post(
  "/:squadId/update",
  CsrfEjsMiddleware.verifyToken,
  MatchSquadEjsController.update,
);

router.post(
  "/:squadId/submit",
  CsrfEjsMiddleware.verifyToken,
  MatchSquadEjsController.submit,
);

router.post(
  "/:squadId/lock",
  CsrfEjsMiddleware.verifyToken,
  MatchSquadEjsController.lock,
);

router.post(
  "/:squadId/delete",
  CsrfEjsMiddleware.verifyToken,
  MatchSquadEjsController.remove,
);

router.get("/:squadId", MatchSquadEjsController.details);

module.exports = router;
