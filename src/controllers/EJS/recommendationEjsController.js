const RecommendationEjsService = require("../../services/EJS/recommendationEjsService");

class RecommendationEjsController {
  static index = async (req, res, next) => {
    try {
      const result = await RecommendationEjsService.getDashboardData(
        req.user._id,
        req.query,
      );

      return res.render("recommendations/index", {
        title: "Player Recommendations | Athletix",
        page: "recommendations",
        activePage: "recommendations",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static details = async (req, res, next) => {
    try {
      const result = await RecommendationEjsService.getPlayerProfile(
        req.params.identifier,
      );

      return res.render("recommendations/details", {
        title: `${result.player.name} | Talent Profile`,
        page: "recommendations",
        activePage: "recommendations",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = RecommendationEjsController;
