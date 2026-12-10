const CoachAnalyticsService = require("../../services/coachAnalyticsService");

class CoachAnalyticsController {
  static getCoachAnalytics = async (req, res, next) => {
    try {
      const { identifier } = req.validated?.params || req.params;

      const data = await CoachAnalyticsService.getCoachAnalytics(identifier);

      return res.status(200).json({
        success: true,
        message: "Coach analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = CoachAnalyticsController;
