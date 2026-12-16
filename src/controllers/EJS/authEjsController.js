const AuthEjsService = require("../../services/EJS/authEjsService");
const logger = require("../../utils/logger");

class AuthEjsController {
  static home = async (req, res, next) => {
    try {
      return res.render("home", {
        title: "Athletix",
        page: "home",
        user: req.user || null,
        csrfToken: req.session.csrfToken,
        error: null,
        success: null,
      });
    } catch (error) {
      next(error);
    }
  };

  static register = async (req, res, next) => {
    try {
      return res.render("auth/register", {
        title: "Register",
        page: "register",
        user: null,
        csrfToken: req.session.csrfToken,
        error: null,
        success: null,
        formData: {},
      });
    } catch (error) {
      next(error);
    }
  };

  static registerCreate = async (req, res, next) => {
    try {
      const result = await AuthEjsService.register(req.body);

      return res.render("auth/verify-email", {
        title: "Verify Email",
        page: "verify-email",
        user: null,
        csrfToken: req.session.csrfToken,
        email: req.body.email,
        message: result.message,
        error: null,
      });
    } catch (error) {
      return res.status(400).render("auth/register", {
        title: "Register",
        page: "register",
        user: null,
        csrfToken: req.session.csrfToken,
        error: error.message,
        success: null,
        formData: {
          name: req.body.name,
          email: req.body.email,
          phone: req.body.phone,
          role: req.body.role,
          sports: req.body.sports,
        },
      });
    }
  };

  static login = async (req, res, next) => {
    try {
      return res.render("auth/login", {
        title: "Login | Athletix",
        page: "login",
        user: null,
        csrfToken: req.session.csrfToken,
        error: null,
        success: req.query.verified
          ? "Your email has been verified. You can now log in."
          : null,
        formData: {},
      });
    } catch (error) {
      next(error);
    }
  };

  static loginCreate = async (req, res, next) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).render("auth/login", {
          title: "Login",
          page: "login",
          user: null,
          csrfToken: req.session.csrfToken,
          error: "Email and password are required",
          success: null,
          formData: {
            email: email || "",
          },
        });
      }

      const result = await AuthEjsService.login({
        email,
        password,
        deviceInfo: req.headers["user-agent"],
        ipAddress: req.ip,
      });

      if (
        !result ||
        !result.user ||
        !result.accessToken ||
        !result.refreshToken ||
        !result.secretKey
      ) {
        throw new Error("Invalid login response from authentication service.");
      }

      req.session.regenerate((sessionError) => {
        if (sessionError) {
          return next(sessionError);
        }

        req.session.auth = {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          secretKey: result.secretKey,
        };

        req.session.save((saveError) => {
          if (saveError) {
            return next(saveError);
          }

          return res.redirect("/dashboard");
        });
      });
    } catch (error) {
      const statusCode = Number.isInteger(error.statusCode)
        ? error.statusCode
        : 500;

      logger.error("Login failed", {
        message: error.message,
        statusCode,
        email: req.body.email,
      });

      return res.status(statusCode).render("auth/login", {
        title: "Login",
        page: "login",
        user: null,
        csrfToken: req.session.csrfToken,
        error:
          statusCode === 500
            ? "Unable to process login right now. Please try again later."
            : error.message,
        success: null,
        formData: {
          email: req.body.email || "",
        },
      });
    }
  };

  static verifyEmail = async (req, res, next) => {
    try {
      return res.render("auth/verify-email", {
        title: "Verify Email",
        page: "verify-email",
        user: null,
        csrfToken: req.session.csrfToken,
        email: req.query.email || "",
        message: null,
        error: null,
      });
    } catch (error) {
      next(error);
    }
  };

  static verifyEmailCreate = async (req, res, next) => {
    try {
      await AuthEjsService.verifyEmailOTP({
        email: req.body.email,
        otp: req.body.otp,
      });

      return res.redirect("/login?verified=true");
    } catch (error) {
      return res.status(400).render("auth/verify-email", {
        title: "Verify Email",
        page: "verify-email",
        user: null,
        csrfToken: req.session.csrfToken,
        email: req.body.email,
        message: null,
        error: error.message,
      });
    }
  };

  static resendEmailOTP = async (req, res, next) => {
    try {
      await AuthEjsService.resendEmailOTP({
        email: req.body.email,
      });

      return res.redirect(
        `/verify-email?email=${encodeURIComponent(req.body.email)}`,
      );
    } catch (error) {
      return res.status(400).render("auth/verify-email", {
        title: "Verify Email",
        page: "verify-email",
        user: null,
        csrfToken: req.session.csrfToken,
        email: req.body.email,
        message: null,
        error: error.message,
      });
    }
  };

  static logout = async (req, res, next) => {
    try {
      const auth = req.session?.auth;

      if (!auth) {
        res.clearCookie("athletix.sid");
        return res.redirect("/login");
      }

      // Revoke the database session
      try {
        await AuthEjsService.logout(auth.accessToken, req.user._id);
      } catch (logoutError) {
        console.error("Session revocation failed:", logoutError.message);
      }

      // Destroy the Express session
      req.session.destroy((error) => {
        if (error) {
          return next(error);
        }

        // Remove the browser session cookie
        res.clearCookie("athletix.sid", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
        });

        return res.redirect("/login?loggedOut=true");
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuthEjsController;
