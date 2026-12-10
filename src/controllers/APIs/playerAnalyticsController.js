const PlayerAnalyticsService = require("../../services/playerAnalyticsService");

class PlayerAnalyticsController {
  static getPlayerAnalytics = async (req, res, next) => {
    try {
      const { identifier } = req.validated?.params || req.params;
      const { sport } = req.validated?.query || req.query;

      const result = await PlayerAnalyticsService.getPlayerAnalytics(
        identifier,
        {
          userId: req.user._id,
          role: req.user.role,
          sport,
        },
      );

      return res.status(200).json({
        success: true,
        message: "Player analytics fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = PlayerAnalyticsController;
