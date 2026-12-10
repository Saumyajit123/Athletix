const SportsEventAnalyticsService = require("../../services/sportsEventAnalyticsService");

class SportsEventAnalyticsController {
  static getOverview = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getOverview(
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Sports event overview fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSportAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getSportAnalytics(
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Sport analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getEventTypeAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getEventTypeAnalytics(
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Event type analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPopularEvents = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getPopularEvents(
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Popular events fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getRegistrationTrends = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getRegistrationTrends(
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Registration trends fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getRevenueAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getRevenueAnalytics(
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Revenue analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSingleEventAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getSingleEventAnalytics(
        req.params.eventId,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Event analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAcademyAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsService.getAcademyAnalytics(
        req.params.academyId,
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Academy event analytics fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = SportsEventAnalyticsController;
