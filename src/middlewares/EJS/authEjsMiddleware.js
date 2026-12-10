const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../../models/user");
const Session = require("../../models/session");
const AuthService = require("../../services/authService");

class AuthEjsMiddleware {
  static protect = async (req, res, next) => {
    try {
      let { accessToken, refreshToken, secretKey } = req.session.auth || {};

      if (!accessToken || !secretKey) {
        req.session.destroy(() => {});
        return res.redirect("/login");
      }

      let decoded;

      try {
        decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET, {
          algorithms: ["HS256"],
        });
      } catch (error) {
        if (!refreshToken) {
          req.session.destroy(() => {});
          return res.redirect("/login");
        }

        try {
          const refreshed = await AuthService.refreshToken({
            refreshToken,
            secretKey,
            deviceInfo: req.headers["user-agent"],
            ipAddress: req.ip,
          });

          accessToken = refreshed.accessToken;
          refreshToken = refreshed.refreshToken;
          secretKey = refreshed.secretKey;

          req.session.auth.accessToken = accessToken;
          req.session.auth.refreshToken = refreshToken;
          req.session.auth.secretKey = secretKey;

          decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET, {
            algorithms: ["HS256"],
          });
        } catch (refreshError) {
          req.session.destroy(() => {});
          return res.redirect("/login");
        }
      }

      const session = await Session.findOne({
        sessionId: decoded.sessionId,
        userId: decoded.sub,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      });

      if (!session) {
        req.session.destroy(() => {});
        return res.redirect("/login");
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
        req.session.destroy(() => {});
        return res.redirect("/login");
      }

      const user = await User.findOne({
        _id: decoded.sub,
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      }).select("-passwordHash");

      if (!user) {
        req.session.destroy(() => {});
        return res.redirect("/login");
      }

      req.user = user;
      req.authSession = session;

      res.locals.user = user;

      return next();
    } catch (error) {
      console.error("EJS authentication error:", error);
      return next(error);
    }
  };

  static guest = (req, res, next) => {
    if (req.session?.auth?.accessToken) {
      return res.redirect("/dashboard");
    }

    next();
  };

  static authorize = (...roles) => {
    return (req, res, next) => {
      const userRole = String(req.user?.role || "").toUpperCase();

      const allowedRoles = roles.map((role) => String(role).toUpperCase());

      if (!req.user || !allowedRoles.includes(userRole)) {
        return res.status(403).render("errors/403", {
          title: "Access Denied",
          user: req.user || null,
          message: `Access denied. Your role (${userRole || "UNKNOWN"}) is not authorized to access this page. Required role: ${allowedRoles.join(", ")}.`,
        });
      }

      next();
    };
  };
}

module.exports = AuthEjsMiddleware;
