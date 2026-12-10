const TournamentAnalyticsService = require("../../services/tournamentAnalyticsService");

class TournamentAnalyticsController {
  static getTournamentAnalytics = async (req, res, next) => {
    try {
      const { identifier } = req.validated?.params || req.params;

      const data =
        await TournamentAnalyticsService.getTournamentAnalytics(identifier);

      return res.status(200).json({
        success: true,
        message: "Tournament analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TournamentAnalyticsController;
