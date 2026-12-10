const PlayerInjuryEjsService = require("../../services/EJS/playerInjuryEjsService");

class PlayerInjuryEjsController {
  static pageData = (req, res) => ({
    title: "Player Injuries | Athletix",
    page: "player-injuries",
    activePage: "player-injuries",
    user: req.user,
    csrfToken: res.locals.csrfToken,
  });

  static index = async (req, res) => {
    try {
      const result = await PlayerInjuryEjsService.getList({
        filters: req.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.render("player-injuries/index", {
        ...this.pageData(req, res),
        ...result,
        success: req.flash("success"),
        error: req.flash("error"),
        role: PlayerInjuryEjsService.getRole(req.user),
      });
    } catch (error) {
      console.error("========== PLAYER INJURY INDEX ERROR ==========");
      console.error(error);
      console.error(error.stack);

      return res.status(500).send(error.message);
    }
  };

  static createPage = async (req, res) => {
    try {
      const formData = await PlayerInjuryEjsService.getFormData(req.user);

      return res.render("player-injuries/form", {
        ...this.pageData(req, res),
        ...formData,
        injury: null,
        isEdit: false,
        success: req.flash("success"),
        error: req.flash("error"),
      });
    } catch (error) {
      console.error("PLAYER INJURY CREATE PAGE ERROR:", error);
      req.flash("error", error.message);
      return res.redirect("/player-injuries");
    }
  };

  static create = async (req, res) => {
    try {
      const injury = await PlayerInjuryEjsService.create(req.user, req.body);

      req.flash("success", "Player injury reported successfully.");
      return res.redirect(`/player-injuries/${injury._id}`);
    } catch (error) {
      console.error("PLAYER INJURY CREATE ERROR:", error);
      req.flash("error", error.message);
      return res.redirect("/player-injuries/create");
    }
  };

  static details = async (req, res) => {
    try {
      const injury = await PlayerInjuryEjsService.getDetails(
        req.user,
        req.params.injuryId,
      );

      return res.render("player-injuries/details", {
        ...this.pageData(req, res),
        injury,
        role: PlayerInjuryEjsService.getRole(req.user),
        success: req.flash("success"),
        error: req.flash("error"),
      });
    } catch (error) {
      console.error("PLAYER INJURY DETAILS ERROR:", error);
      req.flash("error", error.message);
      return res.redirect("/player-injuries");
    }
  };

  static editPage = async (req, res) => {
    try {
      const [injury, formData] = await Promise.all([
        PlayerInjuryEjsService.getEditData(req.user, req.params.injuryId),
        PlayerInjuryEjsService.getFormData(req.user),
      ]);

      return res.render("player-injuries/form", {
        ...this.pageData(req, res),
        ...formData,
        injury,
        isEdit: true,
        success: req.flash("success"),
        error: req.flash("error"),
      });
    } catch (error) {
      console.error("PLAYER INJURY EDIT PAGE ERROR:", error);
      req.flash("error", error.message);
      return res.redirect("/player-injuries");
    }
  };

  static update = async (req, res) => {
    try {
      await PlayerInjuryEjsService.update(
        req.user,
        req.params.injuryId,
        req.body,
      );

      req.flash("success", "Injury record updated successfully.");
      return res.redirect(`/player-injuries/${req.params.injuryId}`);
    } catch (error) {
      console.error("PLAYER INJURY UPDATE ERROR:", error);
      req.flash("error", error.message);
      return res.redirect(`/player-injuries/${req.params.injuryId}/edit`);
    }
  };

  static addRecoveryUpdate = async (req, res) => {
    try {
      await PlayerInjuryEjsService.addRecoveryUpdate(
        req.user,
        req.params.injuryId,
        req.body,
      );

      req.flash("success", "Recovery progress updated successfully.");
      return res.redirect(`/player-injuries/${req.params.injuryId}`);
    } catch (error) {
      console.error("PLAYER INJURY RECOVERY ERROR:", error);
      req.flash("error", error.message);
      return res.redirect(`/player-injuries/${req.params.injuryId}`);
    }
  };

  static reviewReturn = async (req, res) => {
    try {
      await PlayerInjuryEjsService.reviewReturn(
        req.user,
        req.params.injuryId,
        req.body,
      );

      req.flash("success", "Return-to-training review submitted.");
      return res.redirect(`/player-injuries/${req.params.injuryId}`);
    } catch (error) {
      console.error("PLAYER INJURY REVIEW ERROR:", error);
      req.flash("error", error.message);
      return res.redirect(`/player-injuries/${req.params.injuryId}`);
    }
  };

  static delete = async (req, res) => {
    try {
      await PlayerInjuryEjsService.delete(req.user, req.params.injuryId);

      req.flash("success", "Injury record deleted successfully.");
      return res.redirect("/player-injuries");
    } catch (error) {
      console.error("PLAYER INJURY DELETE ERROR:", error);
      req.flash("error", error.message);
      return res.redirect("/player-injuries");
    }
  };
}

module.exports = PlayerInjuryEjsController;
