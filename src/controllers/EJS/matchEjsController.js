const MatchEjsService = require("../../services/EJS/matchEjsService");

class MatchEjsController {
  static getIndex = async (req, res, next) => {
    try {
      const result = await MatchEjsService.getMatches(req.user, req.query);

      return res.render("matches/index", {
        title: "Match Management",
        page: "matches",
        activePage: "matches",
        user: req.user,
        ...result,
        query: req.query,
        success: req.query.success || "",
      });
    } catch (error) {
      next(error);
    }
  };

  static getCreate = async (req, res, next) => {
    try {
      const formData = await MatchEjsService.getFormData(req.user);

      return res.render("matches/create", {
        title: "Schedule Match",
        page: "matches",
        activePage: "matches",
        user: req.user,
        formData,
        errors: [],
        formDataValues: {},
      });
    } catch (error) {
      next(error);
    }
  };

  static postCreate = async (req, res, next) => {
    try {
      const match = await MatchEjsService.createMatch(req.user, req.body);

      req.flash("success", "Match scheduled successfully.");

      return res.redirect(`/matches/${match.slug}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/matches/create");
    }
  };

  static getDetails = async (req, res, next) => {
    try {
      const match = await MatchEjsService.getMatchDetails(
        req.user,
        req.params.identifier,
      );

      const role = MatchEjsService.getRole(req.user);

      return res.render("matches/details", {
        title: match.name || "Match Details",
        page: "matches",
        activePage: "matches",
        user: req.user,
        match,
        canManageMatch:
          role === "MANAGER" &&
          String(match.createdBy) === String(req.user._id),
        errors: [],
      });
    } catch (error) {
      next(error);
    }
  };

  static getEdit = async (req, res, next) => {
    try {
      const role = MatchEjsService.getRole(req.user);

      if (role !== "MANAGER") {
        return res.status(403).render("errors/403", {
          title: "Access Denied",
          user: req.user,
          message: "Only Managers can edit matches.",
        });
      }

      const match = await MatchEjsService.getMatchDetails(
        req.user,
        req.params.identifier,
      );

      if (!["SCHEDULED", "POSTPONED"].includes(match.status)) {
        req.flash?.("error", "This match can no longer be edited.");
        return res.redirect(`/matches/${match.slug}`);
      }

      const scheduledAt = new Date(match.scheduledAt);
      const localDate = new Date(
        scheduledAt.getTime() - scheduledAt.getTimezoneOffset() * 60000,
      )
        .toISOString()
        .slice(0, 16);

      return res.render("matches/edit", {
        title: "Edit Match",
        page: "matches",
        activePage: "matches",
        user: req.user,
        match,
        scheduledAt: localDate,
        errors: [],
      });
    } catch (error) {
      next(error);
    }
  };

  static postUpdate = async (req, res, next) => {
    try {
      const match = await MatchEjsService.updateMatch(
        req.user,
        req.params.identifier,
        req.body,
      );

      req.flash("success", "Match updated successfully.");

      return res.redirect(`/matches/${match.slug}`);
    } catch (error) {
      req.flash("error", error.message);

      return res.redirect(`/matches/${req.params.identifier}/edit`);
    }
  };

  static postStart = async (req, res, next) => {
    try {
      const match = await MatchEjsService.startMatch(
        req.user,
        req.params.identifier,
      );

      req.flash("success", "Match started successfully.");

      return res.redirect(`/matches/${match.slug}`);
    } catch (error) {
      req.flash("error", error.message);

      return res.redirect(`/matches/${req.params.identifier}`);
    }
  };

  static postResult = async (req, res, next) => {
    try {
      const match = await MatchEjsService.completeMatch(
        req.user,
        req.params.identifier,
        req.body,
      );

      req.flash("success", "Match result submitted successfully.");

      return res.redirect(`/matches/${match.slug}`);
    } catch (error) {
      req.flash("error", error.message);

      return res.redirect(`/matches/${req.params.identifier}`);
    }
  };

  static postStatus = async (req, res, next) => {
    try {
      const match = await MatchEjsService.changeMatchStatus(
        req.user,
        req.params.identifier,
        req.body,
      );

      req.flash("success", `Match ${match.status.toLowerCase()} successfully.`);

      return res.redirect(`/matches/${match.slug}`);
    } catch (error) {
      req.flash("error", error.message);

      return res.redirect(`/matches/${req.params.identifier}`);
    }
  };
}

module.exports = MatchEjsController;
