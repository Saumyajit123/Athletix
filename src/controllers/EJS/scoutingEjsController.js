const ScoutingEjsService = require("../../services/EJS/scoutingEjsService");

class ScoutingEjsController {
  static messages(req) {
    return {
      successMessages: req.flash("success"),
      errorMessages: req.flash("error"),
    };
  }

  static async getIndex(req, res, next) {
    try {
      const data = await ScoutingEjsService.getReports(req.query);

      res.render("scouting/index", {
        title: "Scouting Reports",
        page: "scouting",
        activePage: "scouting",
        user: req.user,
        csrfToken: res.locals.csrfToken,
        filters: req.query,
        ...data,
        ...ScoutingEjsController.messages(req),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getPlayers(req, res, next) {
    try {
      const data = await ScoutingEjsService.getPlayers(req.query);

      res.render("scouting/players", {
        title: "Discover Players",
        page: "scouting",
        activePage: "scouting",
        user: req.user,
        csrfToken: res.locals.csrfToken,
        filters: req.query,
        ...data,
        ...ScoutingEjsController.messages(req),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCreateForm(req, res, next) {
    try {
      const playerId = req.query.playerId || "";
      const playersData = await ScoutingEjsService.getPlayers({
        page: 1,
        limit: 100,
      });

      res.render("scouting/form", {
        title: "Create Scouting Report",
        page: "scouting",
        activePage: "scouting",
        user: req.user,
        csrfToken: res.locals.csrfToken,
        report: null,
        players: playersData.players,
        selectedPlayerId: playerId,
        ...ScoutingEjsController.messages(req),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getDetails(req, res, next) {
    try {
      const report = await ScoutingEjsService.getReport(req.params.reportId);

      res.render("scouting/details", {
        title: "Scouting Report Details",
        page: "scouting",
        activePage: "scouting",
        user: req.user,
        csrfToken: res.locals.csrfToken,
        report,
        ...ScoutingEjsController.messages(req),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getEditForm(req, res, next) {
    try {
      const report = await ScoutingEjsService.getReport(req.params.reportId);
      const playersData = await ScoutingEjsService.getPlayers({
        page: 1,
        limit: 100,
      });

      res.render("scouting/form", {
        title: "Edit Scouting Report",
        page: "scouting",
        activePage: "scouting",
        user: req.user,
        csrfToken: res.locals.csrfToken,
        report,
        players: playersData.players,
        selectedPlayerId: report.playerId?._id || report.playerId,
        ...ScoutingEjsController.messages(req),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getPlayerHistory(req, res, next) {
    try {
      const data = await ScoutingEjsService.getPlayerHistory(
        req.params.playerId,
      );

      res.render("scouting/history", {
        title: "Player Scouting History",
        page: "scouting",
        activePage: "scouting",
        user: req.user,
        csrfToken: res.locals.csrfToken,
        ...data,
        ...ScoutingEjsController.messages(req),
      });
    } catch (error) {
      next(error);
    }
  }

  static async createReport(req, res, next) {
    try {
      const report = await ScoutingEjsService.createReport(req.body, req.user);

      req.flash("success", "Scouting report created successfully.");
      res.redirect(`/scouting/report/${report._id}`);
    } catch (error) {
      req.flash("error", error.message || "Unable to create scouting report.");
      res.redirect("/scouting/create");
    }
  }

  static async updateReport(req, res, next) {
    try {
      await ScoutingEjsService.updateReport(req.params.reportId, req.body);

      req.flash("success", "Scouting report updated successfully.");
      res.redirect(`/scouting/report/${req.params.reportId}`);
    } catch (error) {
      req.flash("error", error.message || "Unable to update scouting report.");
      res.redirect(`/scouting/report/${req.params.reportId}/edit`);
    }
  }

  static async updateRecruitmentStatus(req, res, next) {
    try {
      await ScoutingEjsService.updateRecruitmentStatus(
        req.params.reportId,
        req.body,
      );

      req.flash("success", "Recruitment status updated successfully.");
      res.redirect(`/scouting/report/${req.params.reportId}`);
    } catch (error) {
      req.flash(
        "error",
        error.message || "Unable to update recruitment status.",
      );
      res.redirect(`/scouting/report/${req.params.reportId}`);
    }
  }

  static async deleteReport(req, res, next) {
    try {
      await ScoutingEjsService.deleteReport(req.params.reportId);

      req.flash("success", "Scouting report deleted successfully.");
      res.redirect("/scouting");
    } catch (error) {
      req.flash("error", error.message || "Unable to delete scouting report.");
      res.redirect("/scouting");
    }
  }
}

module.exports = ScoutingEjsController;
