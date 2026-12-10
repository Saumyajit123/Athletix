const PlayerPerformanceService = require("../../services/performanceService");

class PerformanceController {
  static createPerformance = async (req, res, next) => {
    try {
      const performance = await PlayerPerformanceService.createPerformance({
        coachId: req.user._id,
        data: req.validated?.body || req.body,
      });

      return res.status(201).json({
        success: true,
        message: "Player performance recorded successfully",
        data: performance,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllPerformances = async (req, res, next) => {
    try {
      const result = await PlayerPerformanceService.getAllPerformances({
        userId: req.user._id,
        role: req.user.role,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Player performances fetched successfully",
        data: result.performance,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSinglePerformance = async (req, res, next) => {
    try {
      const performance = await PlayerPerformanceService.getSinglePerformance({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Player performance fetched successfully",
        data: performance,
      });
    } catch (error) {
      next(error);
    }
  };

  static updatePerformance = async (req, res, next) => {
    try {
      const performance = await PlayerPerformanceService.updatePerformance({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        coachId: req.user._id,
        data: req.validated?.body || req.body,
      });

      return res.status(200).json({
        success: true,
        message: "Player performance updated successfully",
        data: performance,
      });
    } catch (error) {
      next(error);
    }
  };

  static deletePerformance = async (req, res, next) => {
    try {
      await PlayerPerformanceService.deletePerformance({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        coachId: req.user._id,
      });

      return res.status(200).json({
        success: true,
        message: "Player performance deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = PerformanceController;
