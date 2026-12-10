const RankingService = require("../../services/rankingService");

class RankingController {
  static getRankings = async (req, res, next) => {
    try {
      const result = await RankingService.getRankings({
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Player rankings fetched successfully",
        data: result.rankings,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getTopPlayers = async (req, res, next) => {
    try {
      const result = await RankingService.getTopPlayers({
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Top players fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerStatistics = async (req, res, next) => {
    try {
      const result = await RankingService.getPlayerStatistics(
        req.validated?.params?.identifier || req.params.identifier,
      );

      return res.status(200).json({
        success: true,
        message: "Player statistics fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getTournamentRankings = async (req, res, next) => {
    try {
      const { identifier } = req.params;
      const { page, limit, sort } = req.validated?.query || req.query;

      const result = await RankingService.getTournamentRankings(
        identifier,
        page,
        limit,
        sort,
      );

      return res.status(200).json({
        success: true,
        message: "Tournament rankings fetched successfully",
        data: result.rankings,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSportRankings = async (req, res, next) => {
    try {
      const result = await RankingService.getSportRankings({
        sport: req.validated?.params?.sport || req.params.sport,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Sport rankings fetched successfully",
        data: result.rankings,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = RankingController;
