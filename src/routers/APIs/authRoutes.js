const express = require("express");

const AuthController = require("../../controllers/APIs/authController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const Validation = require("../../validations/validation");
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  verifyEmailSchema,
  resendEmailOtpSchema,
  updatePlayerProfileSchema,
} = require("../../validations/authValidation");
const roleMiddleware = require("../../middlewares/roleMiddleware");

const router = express.Router();

// Swagger register:
/**
 * @swagger
 * /api/v1/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               password:
 *                 type: string
 *                 example: John@12345
 *               role:
 *                 type: string
 *                 enum: [MANAGER, COACH, PLAYER]
 *                 example: PLAYER
 *               sports:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [FOOTBALL, CRICKET, BASKETBALL, BADMINTON, TENNIS, SWIMMING]
 *                 example: [FOOTBALL]
 *     responses:
 *       201:
 *         description: Registration successful
 *       400:
 *         description: Validation error
 */
router.post(
  "/register",
  Validation.validate(registerSchema),
  AuthController.register,
);

// Swagger login:
/**
 * @swagger
 * /api/v1/login:
 *   post:
 *     summary: Login to SportSync
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: John@12345
 *     responses:
 *       200:
 *         description: Login successful. Returns authentication tokens and login secret.
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Invalid credentials
 *       403:
 *         description: Account is not approved or active
 */
router.post("/login", Validation.validate(loginSchema), AuthController.login);

// Swagger refresh-token:
/**
 * @swagger
 * /api/v1/refresh-token:
 *   post:
 *     summary: Generate new access token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 example: YOUR_REFRESH_TOKEN
 *     responses:
 *       200:
 *         description: Access token refreshed successfully
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post(
  "/refresh-token",
  Validation.validate(refreshSchema),
  AuthController.refreshToken,
);

// Swagger logout:
/**
 * @swagger
 * /api/v1/logout:
 *   post:
 *     summary: Logout from current session
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *         SecretKey: []
 *     responses:
 *       200:
 *         description: Logout successful
 *       401:
 *         description: Unauthorized
 */
router.post("/logout", AuthMiddleware.protect, AuthController.logout);

// Swagger logout all;
/**
 * @swagger
 * /api/v1/logout-all:
 *   post:
 *     summary: Logout from all active sessions
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *         SecretKey: []
 *     responses:
 *       200:
 *         description: All sessions logged out successfully
 *       401:
 *         description: Unauthorized
 */
router.post("/logout-all", AuthMiddleware.protect, AuthController.logoutAll);


// Swagger get profile:
/**
 * @swagger
 * /api/v1/profile:
 *   get:
 *     summary: Get logged-in user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *         SecretKey: []
 *     responses:
 *       200:
 *         description: Profile fetched successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/profile", AuthMiddleware.protect, AuthController.getProfile);

// Swagger verify-email:
/**
 * @swagger
 * /api/v1/verify-email:
 *   post:
 *     summary: Verify user email using OTP
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid or expired OTP
 *       404:
 *         description: User not found
 */
router.post(
  "/verify-email",
  Validation.validate(verifyEmailSchema),
  AuthController.verifyEmailOTP,
);

// Swagger email-otp:
/**
 * @swagger
 * /api/v1/resend-email-otp:
 *   post:
 *     summary: Resend email verification OTP
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@gmail.com
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       400:
 *         description: Email already verified or invalid request
 *       404:
 *         description: User not found
 */
router.post(
  "/resend-email-otp",
  Validation.validate(resendEmailOtpSchema),
  AuthController.resendEmailOTP,
);

// Swagger update profile:
/**
 * @swagger
 * /api/v1/profile:
 *   put:
 *     summary: Update logged-in user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *         SecretKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Updated
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 */
router.put(
  "/player-profile",
  AuthMiddleware.protect,
  roleMiddleware("PLAYER"),
  Validation.validate(updatePlayerProfileSchema),
  AuthController.updatePlayerProfile,
);

module.exports = router;
