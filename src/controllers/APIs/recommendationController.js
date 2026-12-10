const RecommendationService = require("../../services/recommendationService");

class RecommendationController {
  static getPlayers = async (req, res, next) => {
    try {
      const result = await RecommendationService.getPlayers({
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Players discovered successfully",
        data: result.players,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getTopTalent = async (req, res, next) => {
    try {
      const players = await RecommendationService.getTopTalent({
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Top talent fetched successfully",
        data: players,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerTalentProfile = async (req, res, next) => {
    try {
      const { identifier } = (await req.validated?.params) || req.params;

      const result =
        await RecommendationService.playerTalentProfile(identifier);

      return res.status(200).json({
        success: true,
        message: "Player talent profile fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static suggestionPlayerForTeam = async (req, res, next) => {
    try {
      const { teamId } = req.validated?.params || req.params;

      const query = req.validated?.query || req.query;

      const result = await RecommendationService.suggestedPlayersForTeam({
        teamId,
        ...query,
      });

      return res.status(200).json({
        success: true,
        message: "Suggested players fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = RecommendationController;
