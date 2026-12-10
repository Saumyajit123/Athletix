const PlayerDevelopmentEjsService = require("../../services/EJS/playerDevelopmentEjsService");

class PlayerDevelopmentEjsController {
  static pageData = (req, res) => ({
    title: "Player Development | Athletix",
    page: "player-development",
    activePage: "player-development",
    user: req.user,
    csrfToken: res.locals.csrfToken,
  });

  static index = async (req, res, next) => {
    try {
      const result = await PlayerDevelopmentEjsService.getList(
        req.user,
        req.query,
      );

      return res.render("player-development/index", {
        ...this.pageData(req, res),
        ...result,
        flashSuccess: req.flash("success"),
        flashError: req.flash("error"),
      });
    } catch (error) {
      next(error);
    }
  };

  static createPage = async (req, res, next) => {
    try {
      const formData = await PlayerDevelopmentEjsService.getFormData(req.user);

      return res.render("player-development/form", {
        ...this.pageData(req, res),
        formData,
        assessment: null,
        formAction: "/player-development",
        formTitle: "Create Player Assessment",
        flashSuccess: req.flash("success"),
        flashError: req.flash("error"),
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res, next) => {
    try {
      const assessment = await PlayerDevelopmentEjsService.create(
        req.user,
        req.body,
      );

      req.flash(
        "success",
        "Player development assessment created successfully.",
      );
      return res.redirect(`/player-development/${assessment._id}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/player-development/create");
    }
  };

  static details = async (req, res, next) => {
    try {
      const assessment = await PlayerDevelopmentEjsService.getDetails(
        req.user,
        req.params.developmentId,
      );

      return res.render("player-development/details", {
        ...this.pageData(req, res),
        assessment,
        flashSuccess: req.flash("success"),
        flashError: req.flash("error"),
      });
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/player-development");
    }
  };

  static editPage = async (req, res, next) => {
    try {
      const [assessment, formData] = await Promise.all([
        PlayerDevelopmentEjsService.getEditData(
          req.user,
          req.params.developmentId,
        ),
        PlayerDevelopmentEjsService.getFormData(req.user),
      ]);

      return res.render("player-development/form", {
        ...this.pageData(req, res),
        formData,
        assessment,
        formAction: `/player-development/${assessment._id}/update`,
        formTitle: "Edit Player Assessment",
        flashSuccess: req.flash("success"),
        flashError: req.flash("error"),
      });
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/player-development");
    }
  };

  static update = async (req, res, next) => {
    try {
      await PlayerDevelopmentEjsService.update(
        req.user,
        req.params.developmentId,
        req.body,
      );

      req.flash("success", "Player assessment updated successfully.");
      return res.redirect(`/player-development/${req.params.developmentId}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect(
        `/player-development/${req.params.developmentId}/edit`,
      );
    }
  };

  static history = async (req, res, next) => {
    try {
      const [history, player] = await Promise.all([
        PlayerDevelopmentEjsService.getHistory(req.user, req.params.playerId),
        PlayerDevelopmentEjsService.getPlayerSummary(req.params.playerId),
      ]);

      return res.render("player-development/history", {
        ...this.pageData(req, res),
        history,
        player,
        playerId: req.params.playerId,
        flashSuccess: req.flash("success"),
        flashError: req.flash("error"),
      });
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/player-development");
    }
  };

  static compare = async (req, res, next) => {
    try {
      const comparison = await PlayerDevelopmentEjsService.getComparison(
        req.user,
        req.params.playerId,
      );

      return res.render("player-development/comparison", {
        ...this.pageData(req, res),
        comparison,
        flashSuccess: req.flash("success"),
        flashError: req.flash("error"),
      });
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect(`/player-development/history/${req.params.playerId}`);
    }
  };

  static delete = async (req, res, next) => {
    try {
      await PlayerDevelopmentEjsService.delete(
        req.user,
        req.params.developmentId,
      );

      req.flash("success", "Player assessment deleted successfully.");
      return res.redirect("/player-development");
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/player-development");
    }
  };
}

module.exports = PlayerDevelopmentEjsController;
