const crypto = require("crypto");

const Session = require("../models/session");
const ApiError = require("../utils/apiError");
const { generateToken, hashToken } = require("../utils/generateToken");

class SessionService {
  static refreshToken = async ({
    refreshToken,
    secretKey,
    user,
    deviceInfo,
    ipAddress,
  }) => {
    if (!refreshToken || !secretKey) {
      throw new ApiError(400, "Refresh token and X-Secret-Key are required");
    }

    const refreshTokenHash = hashToken(refreshToken);

    const session = await Session.findOne({
      refreshTokenHash,
      userId: user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      throw new ApiError(401, "Invalid, expired or reused refresh token");
    }

    const suppliedSecretHash = Buffer.from(hashToken(secretKey), "hex");

    const storedSecretHash = Buffer.from(session.secretKeyHash, "hex");

    if (
      suppliedSecretHash.length !== storedSecretHash.length ||
      !crypto.timingSafeEqual(suppliedSecretHash, storedSecretHash)
    ) {
      throw new ApiError(401, "Invalid X-Secret-Key");
    }

    const revokedSession = await Session.findOneAndUpdate(
      {
        _id: session._id,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      },
      { new: true },
    );

    if (!revokedSession) {
      throw new ApiError(401, "Session already used or revoked");
    }

    const credentials = generateToken({
      userId: user._id,
      role: user.role,
    });

    const newSession = await Session.create({
      userId: user._id,
      sessionId: credentials.sessionId,
      refreshTokenHash: credentials.refreshTokenHash,
      secretKeyHash: credentials.secretKeyHash,
      expiresAt: credentials.expiresAt,
      deviceInfo: deviceInfo || session.deviceInfo,
      ipAddress: ipAddress || session.ipAddress,
    });

    return {
      accessToken: credentials.accessToken,
      refreshToken: credentials.refreshToken,
      secretKey: credentials.secretKey,
      session: newSession,
    };
  };

  static logout = async (sessionId, userId) => {
    const session = await Session.findOneAndUpdate(
      {
        sessionId,
        userId,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      },
      {
        new: true,
      },
    );

    if (!session) {
      throw new ApiError(404, "Session not found");
    }

    return {
      message: "Logout successful",
    };
  };

  static logoutAll = async (userId) => {
    await Session.updateMany(
      {
        userId,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      },
    );

    return {
      message: "All sessions logged out successfully",
    };
  };
}

module.exports = SessionService;
