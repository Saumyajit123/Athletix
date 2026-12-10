const PlayerDevelopmentService = require("../../services/playerDevelopmentService");

class PlayerDevelopmentController {
  static createDevelopment = async (req, res, next) => {
    try {
      const assessment = await PlayerDevelopmentService.createDevelopment({
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Player development assessment created successfully",
        data: assessment,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllDevelopment = async (req, res, next) => {
    try {
      const result = await PlayerDevelopmentService.getAllDevelopment({
        filters: req.validated?.query || req.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Development assessments fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getDevelopmentById = async (req, res, next) => {
    try {
      const assessment = await PlayerDevelopmentService.getDevelopmentById({
        developmentId:
          req.validated?.params?.developmentId || req.params.developmentId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Development assessment fetched successfully",
        data: assessment,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateDevelopment = async (req, res, next) => {
    try {
      const assessment = await PlayerDevelopmentService.updateDevelopment({
        developmentId:
          req.validated?.params?.developmentId || req.params.developmentId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Development assessment updated successfully",
        data: assessment,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerDevelopmentHistory = async (req, res, next) => {
    try {
      const history =
        await PlayerDevelopmentService.getPlayerDevelopmentHistory({
          playerId: req.validated?.params?.playerId || req.params.playerId,
          userId: req.user._id,
          role: req.user.role,
        });

      return res.status(200).json({
        success: true,
        message: "Player development history fetched successfully",
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };

  static compareDevelopment = async (req, res, next) => {
    try {
      const comparison = await PlayerDevelopmentService.compareDevelopment({
        playerId: req.validated?.params?.playerId || req.params.playerId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Player development comparison fetched successfully",
        data: comparison,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteDevelopment = async (req, res, next) => {
    try {
      const assessment = await PlayerDevelopmentService.deleteDevelopment({
        developmentId:
          req.validated?.params?.developmentId || req.params.developmentId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Development assessment deleted successfully",
        data: assessment,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = PlayerDevelopmentController;
