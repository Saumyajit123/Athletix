const express = require("express");
const router = express.Router();

const TournamentEjsController = require("../../controllers/EJS/tournamentEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);

const getRole = (req) =>
  String(req.user?.role || req.user?.roleName || "").toUpperCase();

const allowManager = (req, res, next) => {
  if (getRole(req) !== "MANAGER") {
    req.flash?.("error", "Only Managers can create tournaments.");
    return res.redirect("/tournaments");
  }

  next();
};

const allowTournamentEditor = (req, res, next) => {
  if (!["ADMIN", "MANAGER"].includes(getRole(req))) {
    req.flash?.("error", "You are not allowed to edit tournaments.");
    return res.redirect("/tournaments");
  }

  next();
};

const allowAdmin = (req, res, next) => {
  if (getRole(req) !== "ADMIN") {
    req.flash?.("error", "Only Admin can review tournaments.");
    return res.redirect("/tournaments");
  }

  next();
};

router.get("/", TournamentEjsController.getIndex);

router.get("/create", allowManager, TournamentEjsController.getCreate);

router.post(
  "/",
  allowManager,
  CsrfEjsMiddleware.verifyToken,
  TournamentEjsController.postCreate,
);

router.get(
  "/:identifier/edit",
  allowTournamentEditor,
  TournamentEjsController.getEdit,
);

router.post(
  "/:identifier/update",
  allowTournamentEditor,
  CsrfEjsMiddleware.verifyToken,
  TournamentEjsController.postUpdate,
);

router.post(
  "/:identifier/review",
  allowAdmin,
  CsrfEjsMiddleware.verifyToken,
  TournamentEjsController.postReview,
);

router.get("/:identifier", TournamentEjsController.getDetails);

module.exports = router;
