const crypto = require("crypto");

class CsrfEjsMiddleware {
  static setToken = (req, res, next) => {
    try {
      if (!req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
      }

      res.locals.csrfToken = req.session.csrfToken;

      next();
    } catch (error) {
      next(error);
    }
  };

  static verifyToken = (req, res, next) => {
    const sessionToken = req.session?.csrfToken;
    const submittedToken = req.body?._csrf || req.headers["x-csrf-token"];

    if (!sessionToken || !submittedToken) {
      return res.status(403).render("errors/403", {
        title: "Security Check Failed",
        user: req.user || null,
        message: "Your security token is missing. Please reload the page.",
      });
    }

    const expected = Buffer.from(sessionToken, "utf8");
    const actual = Buffer.from(submittedToken, "utf8");

    if (
      expected.length !== actual.length ||
      !crypto.timingSafeEqual(expected, actual)
    ) {
      return res.status(403).render("errors/403", {
        title: "Security Check Failed",
        user: req.user || null,
        message: "Invalid security token. Please reload the page.",
      });
    }

    next();
  };

  static verifyToken = (req, res, next) => {
    const sessionToken = req.session?.csrfToken;

    const submittedToken = req.body?._csrf || req.headers["x-csrf-token"];

    if (!sessionToken || !submittedToken) {
      return res.status(403).render("errors/403", {
        title: "Security Check Failed",
        user: req.user || null,
        message: "Your security token is missing. Please reload the page.",
      });
    }

    const expected = Buffer.from(sessionToken, "utf8");
    const actual = Buffer.from(String(submittedToken), "utf8");

    if (
      expected.length !== actual.length ||
      !crypto.timingSafeEqual(expected, actual)
    ) {
      console.error("CSRF validation failed:", {
        sessionID: req.sessionID,
        hasSessionToken: Boolean(sessionToken),
        hasSubmittedToken: Boolean(submittedToken),
      });

      return res.status(403).render("errors/403", {
        title: "Security Check Failed",
        user: req.user || null,
        message: "Invalid security token. Please reload the page.",
      });
    }

    if (req.body && Object.prototype.hasOwnProperty.call(req.body, "_csrf")) {
      delete req.body._csrf;
    }

    next();
  };
}

module.exports = CsrfEjsMiddleware;
