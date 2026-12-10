const express = require("express");
const TeamEjsController = require("../../controllers/EJS/teamEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

const router = express.Router();

router.use(AuthEjsMiddleware.protect);

const allowTeamManagement = (req, res, next) => {
  const role = String(req.user?.role || req.user?.roleName || "").toUpperCase();

  if (!["ADMIN", "MANAGER"].includes(role)) {
    req.flash?.("error", "Only Admin and Manager can manage teams.");
    return res.redirect("/teams");
  }

  next();
};

router.get("/", TeamEjsController.index);

router.get("/create", allowTeamManagement, TeamEjsController.createPage);

router.post(
  "/",
  allowTeamManagement,
  CsrfEjsMiddleware.verifyToken,
  TeamEjsController.create,
);

router.get(
  "/:identifier/edit",
  allowTeamManagement,
  TeamEjsController.editPage,
);

router.post(
  "/:identifier/update",
  allowTeamManagement,
  CsrfEjsMiddleware.verifyToken,
  TeamEjsController.update,
);

router.post(
  "/:identifier/delete",
  allowTeamManagement,
  CsrfEjsMiddleware.verifyToken,
  TeamEjsController.delete,
);

router.get("/:identifier", TeamEjsController.details);

module.exports = router;
