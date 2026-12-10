const RankingEjsService = require("../../services/EJS/rankingEjsService");

class RankingEjsController {
  static index = async (req, res, next) => {
    try {
      const query = res.locals.validatedData?.query || req.query;

      const result = await RankingEjsService.getRankings(query);

      return res.render("rankings/index", {
        title: "Player Rankings | Athletix",
        page: "rankings",
        activePage: "rankings",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static details = async (req, res, next) => {
    try {
      const result = await RankingEjsService.getPlayerDetails(
        req.params.identifier,
      );

      return res.render("rankings/details", {
        title: `${result.player.name} | Player Statistics`,
        page: "rankings",
        activePage: "rankings",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = RankingEjsController;
