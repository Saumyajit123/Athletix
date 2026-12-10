const express = require("express");
const router = express.Router();

const MatchEjsController = require("../../controllers/EJS/matchEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);

const getRole = (req) =>
  String(req.user?.role || req.user?.roleName || "").toUpperCase();

const allowManager = (req, res, next) => {
  if (getRole(req) !== "MANAGER") {
    req.flash?.("error", "Only Managers can manage matches.");
    return res.redirect("/matches");
  }

  next();
};

// Match listing
router.get("/", MatchEjsController.getIndex);

// Create match
router.get("/create", allowManager, MatchEjsController.getCreate);

router.post(
  "/",
  allowManager,
  CsrfEjsMiddleware.verifyToken,
  MatchEjsController.postCreate,
);

// Edit match
router.get("/:identifier/edit", allowManager, MatchEjsController.getEdit);

router.post(
  "/:identifier/update",
  allowManager,
  CsrfEjsMiddleware.verifyToken,
  MatchEjsController.postUpdate,
);

// Match lifecycle
router.post(
  "/:identifier/start",
  allowManager,
  CsrfEjsMiddleware.verifyToken,
  MatchEjsController.postStart,
);

router.post(
  "/:identifier/result",
  allowManager,
  CsrfEjsMiddleware.verifyToken,
  MatchEjsController.postResult,
);

router.post(
  "/:identifier/status",
  allowManager,
  CsrfEjsMiddleware.verifyToken,
  MatchEjsController.postStatus,
);

// Match details must remain after the specific routes
router.get("/:identifier", MatchEjsController.getDetails);

module.exports = router;
