const express = require("express");
const router = express.Router();

const ProfileEjsController = require("../../controllers/EJS/profileEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const uploadEjsMiddleware = require("../../middlewares/EJS/uploadEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");

router.use(AuthEjsMiddleware.protect);

router.get("/profile", ProfileEjsController.profile);

router.post(
  "/profile/upload-picture",
  uploadEjsMiddleware.single("profilePicture"),
  CsrfEjsMiddleware.verifyToken,
  ProfileEjsController.uploadProfilePicture,
);

router.post(
  "/profile/delete-picture",
  CsrfEjsMiddleware.verifyToken,
  ProfileEjsController.deleteProfilePicture,
);

module.exports = router;
