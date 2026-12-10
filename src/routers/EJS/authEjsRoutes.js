const express = require("express");
const router = express.Router();

const AuthEjsController = require("../../controllers/EJS/authEjsController");
const MarketingEjsController = require("../../controllers/EJS/marketingEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");
const ValidateEjsMiddleware = require("../../middlewares/EJS/validateEjsMiddleware");

const {
  registerEjsSchema,
  loginEjsSchema,
  verifyEmailEjsSchema,
  resendOtpEjsSchema,
} = require("../../validations/ejsValidation");

router.get("/", CsrfEjsMiddleware.setToken, AuthEjsController.home);

// Public marketing pages
router.get("/about", CsrfEjsMiddleware.setToken, MarketingEjsController.about);
router.get("/features", CsrfEjsMiddleware.setToken, MarketingEjsController.features);
router.get("/sports", CsrfEjsMiddleware.setToken, MarketingEjsController.sports);
router.get("/contact", CsrfEjsMiddleware.setToken, MarketingEjsController.contact);

// Register page
router.get(
  "/register",
  AuthEjsMiddleware.guest,
  CsrfEjsMiddleware.setToken,
  AuthEjsController.register,
);

router.post(
  "/register",
  AuthEjsMiddleware.guest,
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(registerEjsSchema, {
    view: "auth/register",
    title: "Register",
    page: "register",
  }),
  AuthEjsController.registerCreate,
);

// Login page
router.get(
  "/login",
  AuthEjsMiddleware.guest,
  CsrfEjsMiddleware.setToken,
  AuthEjsController.login,
);

router.post(
  "/login",
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(loginEjsSchema, {
    view: "auth/login",
    title: "Login",
    page: "login",
  }),
  AuthEjsController.loginCreate,
);

// Email verification page
router.get(
  "/verify-email",
  AuthEjsMiddleware.guest,
  CsrfEjsMiddleware.setToken,
  AuthEjsController.verifyEmail,
);

router.post(
  "/verify-email",
  AuthEjsMiddleware.guest,
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(verifyEmailEjsSchema, {
    view: "auth/verify-email",
    title: "Verify Email",
    page: "verify-email",
  }),
  AuthEjsController.verifyEmailCreate,
);

router.post(
  "/resend-email-otp",
  AuthEjsMiddleware.guest,
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(resendOtpEjsSchema, {
    view: "auth/verify-email",
    title: "Verify Email",
    page: "verify-email",
  }),
  AuthEjsController.resendEmailOTP,
);

// Logout
router.post(
  "/logout",
  AuthEjsMiddleware.protect,
  CsrfEjsMiddleware.verifyToken,
  AuthEjsController.logout,
);

module.exports = router;
