const ScoutingService = require("../../services/scoutingService");

class ScoutingController {
  static discoverPlayers = async (req, res, next) => {
    try {
      const data = await ScoutingService.discoverPlayers(req.query);

      return res.status(200).json({
        success: true,
        message: "Players discovered successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static createScoutingReport = async (req, res, next) => {
    try {
      const data = await ScoutingService.createScoutingReport(
        req.body,
        req.user,
      );

      return res.status(201).json({
        success: true,
        message: "Scouting report created successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllScoutingReports = async (req, res, next) => {
    try {
      const data = await ScoutingService.getAllScoutingReports(req.query);

      return res.status(200).json({
        success: true,
        message: "Scouting reports fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getScoutingReportById = async (req, res, next) => {
    try {
      const data = await ScoutingService.getScoutingReportById(
        req.params.reportId,
      );

      return res.status(200).json({
        success: true,
        message: "Scouting report fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateScoutingReport = async (req, res, next) => {
    try {
      const data = await ScoutingService.updateScoutingReport(
        req.params.reportId,
        req.body,
      );

      return res.status(200).json({
        success: true,
        message: "Scouting report updated successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateRecruitmentStatus = async (req, res, next) => {
    try {
      const data = await ScoutingService.updateRecruitmentStatus(
        req.params.reportId,
        req.body.recruitmentStatus,
        req.body.notes,
      );

      return res.status(200).json({
        success: true,
        message: "Recruitment status updated successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerScoutingHistory = async (req, res, next) => {
    try {
      const data = await ScoutingService.getPlayerScoutingHistory(
        req.params.playerId,
      );

      return res.status(200).json({
        success: true,
        message: "Player scouting history fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteScoutingReport = async (req, res, next) => {
    try {
      const data = await ScoutingService.deleteScoutingReport(
        req.params.reportId,
      );

      return res.status(200).json({
        success: true,
        message: "Scouting report deleted successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ScoutingController;
