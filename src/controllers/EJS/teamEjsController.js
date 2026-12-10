const TeamEjsService = require("../../services/EJS/teamEjsService");

class TeamEjsController {
  static index = async (req, res, next) => {
    try {
      const data = await TeamEjsService.getTeams(req.user, req.query);

      return res.render("teams/index", {
        title: "Team Management",
        page: "teams",
        activePage: "teams",
        user: req.user,
        query: req.query,
        ...data,
      });
    } catch (error) {
      next(error);
    }
  };

  static createPage = async (req, res, next) => {
    try {
      const formData = await TeamEjsService.getTeamFormData(req.user);

      return res.render("teams/create", {
        title: "Create Team",
        page: "teams",
        activePage: "teams",
        user: req.user,
        ...formData,
        error: null,
        formData: {},
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res, next) => {
    try {
      const team = await TeamEjsService.createTeam(req.body, req.user);

      req.flash("success", "Team created successfully.");

      return res.redirect("/teams");
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/teams/create");
    }
  };

  static details = async (req, res, next) => {
    try {
      const team = await TeamEjsService.getTeamDetails(
        req.params.identifier,
        req.user,
      );

      return res.render("teams/details", {
        title: team.name,
        page: "teams",
        activePage: "teams",
        user: req.user,
        team,
        query: req.query,
      });
    } catch (error) {
      next(error);
    }
  };

  static editPage = async (req, res, next) => {
    try {
      const [team, formData] = await Promise.all([
        TeamEjsService.getTeamDetails(req.params.identifier, req.user),
        TeamEjsService.getTeamFormData(req.user),
      ]);

      return res.render("teams/edit", {
        title: "Edit Team",
        page: "teams",
        activePage: "teams",
        user: req.user,
        team,
        ...formData,
        error: null,
      });
    } catch (error) {
      next(error);
    }
  };

  static update = async (req, res, next) => {
    try {
      const team = await TeamEjsService.updateTeam(
        req.params.identifier,
        req.body,
        req.user,
      );

      req.flash("success", "Team updated successfully.");

      return res.redirect(`/teams/${team.slug}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect(`/teams/${req.params.identifier}/edit`);
    }
  };

  static delete = async (req, res, next) => {
    try {
      await TeamEjsService.deleteTeam(req.params.identifier, req.user);

      req.flash("success", "Team deleted successfully.");

      return res.redirect("/teams");
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/teams");
    }
  };
}

module.exports = TeamEjsController;
