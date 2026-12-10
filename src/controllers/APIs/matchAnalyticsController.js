const MatchAnalyticsService = require("../../services/matchAnalyticsService");

class MatchAnalyticsController {
  static getMatchAnalytics = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsService.getMatchAnalytics(
        req.params.matchId,
      );

      return res.status(200).json({
        success: true,
        message: "Match analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getMatchSummary = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsService.getMatchSummary(
        req.params.matchId,
      );

      return res.status(200).json({
        success: true,
        message: "Match summary fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getMatchPlayers = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsService.getMatchPlayers(
        req.params.matchId,
      );

      return res.status(200).json({
        success: true,
        message: "Match players fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getTeamMatchHistory = async (req, res, next) => {
    try {
      const { page = 1, limit = 10 } = req.query;

      const data = await MatchAnalyticsService.getTeamMatchHistory(
        req.params.teamId,
        Number(page),
        Number(limit),
      );

      return res.status(200).json({
        success: true,
        message: "Team match history fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getTeamStatistics = async (req, res, next) => {
    try {
      const data = await MatchAnalyticsService.getTeamStatistics(
        req.params.teamId,
      );

      return res.status(200).json({
        success: true,
        message: "Team statistics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getHeadToHead = async (req, res, next) => {
    try {
      const { teamAId, teamBId } = req.params;

      const data = await MatchAnalyticsService.getHeadToHead(teamAId, teamBId);

      return res.status(200).json({
        success: true,
        message: "Head-to-head analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = MatchAnalyticsController;
