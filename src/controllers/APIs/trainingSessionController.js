const TrainingSessionService = require("../../services/trainingSessionService");
const ApiError = require("../../utils/apiError");

class TrainingSessionController {
  static createSession = async (req, res, next) => {
    try {
      const session = await TrainingSessionService.createSession({
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Training session created successfully",
        data: session,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllSessions = async (req, res, next) => {
    try {
      const result = await TrainingSessionService.getAllSessions({
        filters: req.validated?.query || req.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training sessions fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSessionById = async (req, res, next) => {
    try {
      const session = await TrainingSessionService.getSessionById({
        identifier: req.validated?.params?.sessionId || req.params.sessionId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training session fetched successfully",
        data: session,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateSession = async (req, res, next) => {
    try {
      const session = await TrainingSessionService.updateSession({
        sessionId: req.validated?.params?.sessionId || req.params.sessionId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training session updated successfully",
        data: session,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateSessionStatus = async (req, res, next) => {
    try {
      const session = await TrainingSessionService.updateSessionStatus({
        sessionId: req.validated?.params?.sessionId || req.params.sessionId,
        status: req.body.status,
        reason: req.body.reason,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training session status updated successfully",
        data: session,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteSession = async (req, res, next) => {
    try {
      const session = await TrainingSessionService.deleteSession({
        sessionId: req.validated?.params?.sessionId || req.params.sessionId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training session deleted successfully",
        data: session,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TrainingSessionController;
