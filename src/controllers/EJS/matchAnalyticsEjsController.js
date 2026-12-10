const MatchAnalyticsEjsService = require("../../services/EJS/matchAnalyticsEjsService");

class MatchAnalyticsEjsController {
  static getIndex = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsEjsService.getDashboard(
        req.user,
        req.query,
      );

      return res.render("match-analytics/index", {
        title: "Match Analytics",
        page: "match-analytics",
        activePage: "match-analytics",
        user: req.user,
        ...data,
        success: req.flash ? req.flash("success") : [],
        error: req.flash ? req.flash("error") : [],
      });
    } catch (error) {
      next(error);
    }
  };

  static getMatch = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsEjsService.getMatchAnalytics(
        req.user,
        req.params.identifier,
      );

      return res.render("match-analytics/match", {
        title: "Match Analytics",
        page: "match-analytics",
        activePage: "match-analytics",
        user: req.user,
        ...data,
        success: req.flash ? req.flash("success") : [],
        error: req.flash ? req.flash("error") : [],
      });
    } catch (error) {
      next(error);
    }
  };

  static getTeam = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsEjsService.getTeamAnalytics(
        req.user,
        req.params.teamId,
      );

      return res.render("match-analytics/team", {
        title: `${data.team.name} Analytics`,
        page: "match-analytics",
        activePage: "match-analytics",
        user: req.user,
        ...data,
        success: req.flash ? req.flash("success") : [],
        error: req.flash ? req.flash("error") : [],
      });
    } catch (error) {
      next(error);
    }
  };

  static getHeadToHead = async (req, res, next) => {
    try {
      const teams = await MatchAnalyticsEjsService.getTeams(req.user);
      let comparison = null;

      if (req.query.teamAId && req.query.teamBId) {
        comparison = await MatchAnalyticsEjsService.getHeadToHead(
          req.user,
          req.query.teamAId,
          req.query.teamBId,
        );
      }

      return res.render("match-analytics/head-to-head", {
        title: "Head-to-Head Analytics",
        page: "match-analytics",
        activePage: "match-analytics",
        user: req.user,
        teams,
        comparison,
        selectedTeamA: req.query.teamAId || "",
        selectedTeamB: req.query.teamBId || "",
        success: req.flash ? req.flash("success") : [],
        error: req.flash ? req.flash("error") : [],
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = MatchAnalyticsEjsController;
