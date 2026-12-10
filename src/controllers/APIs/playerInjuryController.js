const PlayerInjuryService = require("../../services/playerInjuryService");

class PlayerInjuryController {
  static createInjury = async (req, res, next) => {
    try {
      const injury = await PlayerInjuryService.createInjury({
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Player injury reported successfully",
        data: injury,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllInjuries = async (req, res, next) => {
    try {
      const result = await PlayerInjuryService.getAllInjuries({
        filters: req.validated?.query || req.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Injury records fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getInjuryById = async (req, res, next) => {
    try {
      const injury = await PlayerInjuryService.getInjuryById({
        injuryId: req.validated?.params?.injuryId || req.params.injuryId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Injury record fetched successfully",
        data: injury,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateInjury = async (req, res, next) => {
    try {
      const injury = await PlayerInjuryService.updateInjury({
        injuryId: req.validated?.params?.injuryId || req.params.injuryId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Injury record updated successfully",
        data: injury,
      });
    } catch (error) {
      next(error);
    }
  };

  static addRecoveryUpdate = async (req, res, next) => {
    try {
      const injury = await PlayerInjuryService.addRecoveryUpdate({
        injuryId: req.validated?.params?.injuryId || req.params.injuryId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Recovery progress updated successfully",
        data: injury,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewReturn = async (req, res, next) => {
    try {
      const injury = await PlayerInjuryService.reviewReturn({
        injuryId: req.validated?.params?.injuryId || req.params.injuryId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Return-to-training review completed",
        data: injury,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerInjuryHistory = async (req, res, next) => {
    try {
      const history = await PlayerInjuryService.getPlayerInjuryHistory({
        playerId: req.validated?.params?.playerId || req.params.playerId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Player injury history fetched successfully",
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteInjury = async (req, res, next) => {
    try {
      const injury = await PlayerInjuryService.deleteInjury({
        injuryId: req.validated?.params?.injuryId || req.params.injuryId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Injury record deleted successfully",
        data: injury,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = PlayerInjuryController;
