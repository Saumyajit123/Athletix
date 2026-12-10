const MatchSquadEjsService = require("../../services/EJS/matchSquadEjsService");

class MatchSquadEjsController {
  static pageData = (req, res, title) => ({
    title,
    page: "match-squads",
    activePage: "match-squads",
    user: req.user,
    csrfToken: res.locals.csrfToken,
    success: req.flash("success"),
    error: req.flash("error"),
  });

  static index = async (req, res, next) => {
    try {
      const [result, formData] = await Promise.all([
        MatchSquadEjsService.getList(req.user, req.query),
        MatchSquadEjsService.getFormData(req.user),
      ]);

      return res.render("match-squads/index", {
        ...this.pageData(req, res, "Match Squads"),
        ...result,
        ...formData,
      });
    } catch (error) {
      next(error);
    }
  };

  static createPage = async (req, res, next) => {
    try {
      const formData = await MatchSquadEjsService.getFormData(req.user);

      return res.render("match-squads/form", {
        ...this.pageData(req, res, "Create Match Squad"),
        ...formData,
        squad: null,
        availability: null,
        formAction: "/match-squads",
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res) => {
    try {
      const squad = await MatchSquadEjsService.create(req.user, req.body);

      req.flash("success", "Match squad created successfully.");
      return res.redirect(`/match-squads/${squad._id}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/match-squads/create");
    }
  };

  static availability = async (req, res, next) => {
    try {
      const availability = await MatchSquadEjsService.getAvailability(
        req.user,
        req.params.matchId,
        req.params.teamId,
      );

      return res.json({ success: true, data: availability });
    } catch (error) {
      next(error);
    }
  };

  static details = async (req, res, next) => {
    try {
      const squad = await MatchSquadEjsService.getDetails(
        req.user,
        req.params.squadId,
      );

      return res.render("match-squads/details", {
        ...this.pageData(req, res, "Squad Details"),
        squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static editPage = async (req, res, next) => {
    try {
      const squad = await MatchSquadEjsService.getDetails(
        req.user,
        req.params.squadId,
      );

      if (squad.squadStatus !== "DRAFT") {
        req.flash("error", "Only draft squads can be edited.");
        return res.redirect(`/match-squads/${squad._id}`);
      }

      const formData = await MatchSquadEjsService.getFormData(req.user);
      const availability = await MatchSquadEjsService.getAvailability(
        req.user,
        squad.matchId,
        squad.teamId,
      );

      return res.render("match-squads/form", {
        ...this.pageData(req, res, "Edit Match Squad"),
        ...formData,
        squad,
        availability,
        formAction: `/match-squads/${squad._id}/update`,
      });
    } catch (error) {
      next(error);
    }
  };

  static update = async (req, res) => {
    try {
      await MatchSquadEjsService.update(req.user, req.params.squadId, req.body);

      req.flash("success", "Match squad updated successfully.");
      return res.redirect(`/match-squads/${req.params.squadId}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect(`/match-squads/${req.params.squadId}/edit`);
    }
  };

  static submit = async (req, res) => {
    try {
      await MatchSquadEjsService.submit(req.user, req.params.squadId);
      req.flash("success", "Squad submitted successfully.");
    } catch (error) {
      req.flash("error", error.message);
    }

    return res.redirect(`/match-squads/${req.params.squadId}`);
  };

  static lock = async (req, res) => {
    try {
      await MatchSquadEjsService.lock(req.user, req.params.squadId);
      req.flash("success", "Squad locked successfully.");
    } catch (error) {
      req.flash("error", error.message);
    }

    return res.redirect(`/match-squads/${req.params.squadId}`);
  };

  static remove = async (req, res) => {
    try {
      await MatchSquadEjsService.remove(req.user, req.params.squadId);
      req.flash("success", "Draft squad deleted successfully.");
    } catch (error) {
      req.flash("error", error.message);
    }

    return res.redirect("/match-squads");
  };
}

module.exports = MatchSquadEjsController;
