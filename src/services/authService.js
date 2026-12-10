const jwt = require("jsonwebtoken");
const bcryptjs = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/user");
const Session = require("../models/session");
const { generateToken, hashToken } = require("../utils/generateToken");
const ApiError = require("../utils/apiError");
const SessionService = require("./sessionService");
const OTP = require("../models/otp");
const sendMail = require("../utils/sendMail");

class AuthService {
  static register = async ({
    name,
    email,
    password,
    phone,
    role = "PLAYER",
    sports = [],
    department,
    adminRegistrationKey,
  }) => {
    const normalizedEmail = email.toLowerCase().trim();

    const allowedRoles = ["ADMIN", "MANAGER", "COACH", "PLAYER"];

    if (!allowedRoles.includes(role)) {
      throw new ApiError(404, "Invalid user role");
    }

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone }],
    });

    if (existingUser) {
      throw new ApiError(409, "Email or Phone number already registered");
    }

    let isInitialAdmin = false;
    let approvalStatus = "PENDING";

    if (role === "ADMIN") {
      if (
        !adminRegistrationKey ||
        adminRegistrationKey !== process.env.ADMIN_REGISTRATION_KEY
      ) {
        throw new ApiError(403, "Invalid admin registration key");
      }

      const existingAdmin = await User.findOne({
        isInitialAdmin: true,
      });

      if (existingAdmin) {
        throw new ApiError(403, "Initial Admin has already been registered");
      }

      isInitialAdmin = true;
      approvalStatus = "APPROVED";
    }

    const passwordHash = await bcryptjs.hash(password, 12);

    try {
      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        phone,
        passwordHash,
        role,
        sports: ["COACH", "PLAYER"].includes(role) ? sports : [],
        department: role === "MANAGER" ? department : null,
        isInitialAdmin,
        approvalStatus,
        accountStatus: "ACTIVE",
        isEmailVerified: role === "ADMIN",
        managerId: null,
        approvedBy: role === "ADMIN" ? null : null,
      });

      if (role !== "ADMIN") {
        try {
          await this.generateAndSendOTP(user);
        } catch (error) {
          throw new ApiError(
            502,
            "Registration completed, but OTP email could not be sent. Please resend OTP.",
          );
        }
      }

      return {
        message:
          role === "ADMIN"
            ? "Admin registered successfully. You can now login."
            : "Registration successful. Please verify your email using the OTP sent to your email address.",
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          department: user.department,
          sports: user.sports,
          approvalStatus: user.approvalStatus,
          isEmailVerified: user.isEmailVerified,
        },
      };
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(409, "Admin already exists");
      }

      throw error;
    }
  };

  static login = async ({ email, password, deviceInfo, ipAddress }) => {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      isDeleted: false,
    }).select("+passwordHash");

    if (!user) {
      throw new ApiError(401, "Invalid email or password");
    }

    const isPasswordValid = await bcryptjs.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid email or password");
    }

    if (user.accountStatus !== "ACTIVE") {
      throw new ApiError(403, "Your account is not active");
    }

    if (!user.isEmailVerified) {
      throw new ApiError(403, "Please verify your email first");
    }

    if (user.approvalStatus === "PENDING") {
      const message =
        user.role === "MANAGER"
          ? "Your account is waiting for Admin approval"
          : "Your account is waiting for Manager approval";

      throw new ApiError(403, message);
    }

    if (user.approvalStatus === "REJECTED") {
      throw new ApiError(403, "Your registration has been rejected");
    }

    const tokens = generateToken({
      userId: user._id,
      role: user.role,
    });

    await Session.create({
      userId: user._id,
      sessionId: tokens.sessionId,
      refreshTokenHash: tokens.refreshTokenHash,
      secretKeyHash: tokens.secretKeyHash,
      expiresAt: tokens.expiresAt,
      deviceInfo,
      ipAddress,
    });

    return {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        department: user.department,
        sports: user.sports,
        approvalStatus: user.approvalStatus,
        profileImage: user.profileImage,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      secretKey: tokens.secretKey,
    };
  };

  static refreshToken = async ({
    refreshToken,
    secretKey,
    deviceInfo,
    ipAddress,
  }) => {
    let decoded;

    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (error) {
      throw new ApiError(401, "Invalid or expired refresh token");
    }

    if (decoded.type !== "refresh") {
      throw new ApiError(401, "Invalid refresh token");
    }

    const user = await User.findOne({
      _id: decoded.sub,
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(401, "User not found or inactive");
    }

    return SessionService.refreshSession({
      refreshToken,
      secretKey,
      user,
      deviceInfo,
      ipAddress,
    });
  };

  static logout = async ({ userId, sessionId }) => {
    return SessionService.logout(sessionId, userId);
  };

  static logoutAll = async (userId) => {
    return SessionService.logoutAll(userId);
  };

  static generateAndSendOTP = async (user) => {
    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OTP.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          otpHash,
          expiresAt,
          attempts: 0,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    );

    await sendMail({
      to: user.email,
      subject: "SportSync Email Verification OTP",
      html: `
      <div style="font-family:Arial,sans-serif;max-width:550px;margin:auto;padding:25px;border:1px solid #ddd;border-radius:10px;">
        <h2 style="color:#2563eb;">SportSync</h2>
        <h3>Email Verification</h3>
        <p>Hello ${user.name},</p>
        <p>Use the following OTP to verify your email address.</p>
        <h1 style="letter-spacing:8px;color:#2563eb;">${otp}</h1>
        <p>This OTP is valid for <strong>10 minutes</strong>.</p>
        <p>If you did not request this verification, please ignore this email.</p>
      </div>
    `,
    });

    return true;
  };

  static verifyEmailOTP = async ({ email, otp }) => {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.role === "ADMIN") {
      throw new ApiError(400, "Admin email is automatically verified");
    }

    if (user.isEmailVerified) {
      throw new ApiError(400, "Email is already verified");
    }

    const otpRecord = await OTP.findOne({
      userId: user._id,
    });

    if (!otpRecord) {
      throw new ApiError(
        400,
        "OTP not found or expired. Please request a new OTP",
      );
    }

    if (otpRecord.expiresAt <= new Date()) {
      await OTP.deleteOne({ _id: otpRecord._id });

      throw new ApiError(400, "OTP expired. Please request a new OTP");
    }

    if (otpRecord.attempts >= 5) {
      await OTP.deleteOne({ _id: otpRecord._id });

      throw new ApiError(
        429,
        "Maximum OTP attempts exceeded. Request a new OTP",
      );
    }

    const suppliedHash = crypto.createHash("sha256").update(otp).digest();

    const storedHash = Buffer.from(otpRecord.otpHash, "hex");

    if (
      suppliedHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(suppliedHash, storedHash)
    ) {
      otpRecord.attempts += 1;
      await otpRecord.save();

      throw new ApiError(400, "Invalid OTP");
    }

    user.isEmailVerified = true;
    await user.save();

    await OTP.deleteOne({
      userId: user._id,
    });

    return {
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      approvalStatus: user.approvalStatus,
      message:
        user.role === "MANAGER"
          ? "Email verified. Waiting for Admin approval."
          : "Email verified. Waiting for Manager approval.",
    };
  };

  static resendEmailOTP = async ({ email }) => {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.role === "ADMIN") {
      throw new ApiError(400, "Admin email is automatically verified");
    }

    if (user.isEmailVerified) {
      throw new ApiError(400, "Email is already verified");
    }

    await this.generateAndSendOTP(user);

    return {
      email: user.email,
      message: "A new OTP has been sent to your email",
    };
  };

  static updatePlayerProfile = async (playerId, data) => {
    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      isDeleted: false,
    });

    if (!player) {
      throw new ApiError(404, "Player not found");
    }

    if (data.phone && data.phone !== player.phone) {
      const existingPhone = await User.findOne({
        phone: data.phone,
        _id: { $ne: playerId },
        isDeleted: false,
      }).select("_id");

      if (existingPhone) {
        throw new ApiError(409, "Phone number is already registered");
      }
    }

    const updateFields = {};

    if (data.name !== undefined) {
      updateFields.name = data.name.trim();
    }

    if (data.phone !== undefined) {
      updateFields.phone = data.phone.trim();
    }

    if (data.sports !== undefined) {
      updateFields.sports = [
        ...new Set(data.sports.map((sport) => sport.trim().toUpperCase())),
      ];
    }

    const updatedPlayer = await User.findOneAndUpdate(
      {
        _id: playerId,
        role: "PLAYER",
        isDeleted: false,
      },
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
      },
    )
      .select("-passwordHash")
      .lean();

    if (!updatedPlayer) {
      throw new ApiError(404, "Player not found");
    }

    return updatedPlayer;
  };
}

module.exports = AuthService;
