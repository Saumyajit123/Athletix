const TeamAnalyticsService = require("../../services/teamAnalyticsService");

class TeamAnalyticsController {
  static getTeamAnalytics = async (req, res, next) => {
    try {
      const identifier = req.params.identifier;

      const data = await TeamAnalyticsService.getTeamAnalytics(identifier);

      return res.status(200).json({
        success: true,
        message: "Team analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TeamAnalyticsController;
