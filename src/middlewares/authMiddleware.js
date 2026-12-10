const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/user");
const Session = require("../models/session");
const ApiError = require("../utils/apiError");

class AuthMiddleware {
  static async protect(req, res, next) {
    try {
      const authorization = req.headers.authorization;
      const secretKey = req.headers["x-secret-key"];

      if (!authorization || !authorization.startsWith("Bearer")) {
        throw new ApiError(401, "Access token is required");
      }

      if (!secretKey) {
        throw new ApiError(401, "X-Secret-Key header required");
      }

      const accessToken = authorization.split(" ")[1];

      let decoded;

      try {
        decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET, {
          algorithms: ["HS256"],
        });
      } catch (error) {
        throw new ApiError(401, "Invalid or expired access token");
      }

      const session = await Session.findOne({
        sessionId: decoded.sessionId,
        userId: decoded.userId || decoded.sub,
        revokedAt: null,
        expiresAt: {
          $gt: new Date(),
        },
      });

      if (!session) {
        throw new ApiError(
          401,
          "Session expired or revoked. Please login again",
        );
      }

      const suppliedHash = crypto
        .createHash("sha256")
        .update(secretKey)
        .digest();

      const storedHash = Buffer.from(session.secretKeyHash, "hex");

      if (
        suppliedHash.length !== storedHash.length ||
        !crypto.timingSafeEqual(suppliedHash, storedHash)
      ) {
        throw new ApiError(401, "Invalid X-Secret-Key");
      }

      const user = await User.findOne({
        _id: decoded.sub,
        accountStatus: "ACTIVE",
        isDeleted: false,
      });

      if (!user) {
        throw new ApiError(401, "User not found or account inactive");
      }

      req.user = user;
      req.session = session;

      next();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthMiddleware;
