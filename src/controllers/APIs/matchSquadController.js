const MatchSquadService = require("../../services/matchSquadService");

class MatchSquadController {
  static getMatchAvailability = async (req, res, next) => {
    try {
      const result = await MatchSquadService.getMatchAvailability({
        matchId: req.params.matchId,
        teamId: req.params.teamId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match player availability fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static createSquad = async (req, res, next) => {
    try {
      const squad = await MatchSquadService.createSquad({
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Match squad created successfully",
        data: squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSquad = async (req, res, next) => {
    try {
      const squad = await MatchSquadService.getSquad({
        matchId: req.params.matchId,
        teamId: req.params.teamId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match squad fetched successfully",
        data: squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateSquad = async (req, res, next) => {
    try {
      const squad = await MatchSquadService.updateSquad({
        squadId: req.params.squadId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match squad updated successfully",
        data: squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static submitSquad = async (req, res, next) => {
    try {
      const squad = await MatchSquadService.submitSquad({
        squadId: req.params.squadId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match squad submitted successfully",
        data: squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static lockSquad = async (req, res, next) => {
    try {
      const squad = await MatchSquadService.lockSquad({
        squadId: req.params.squadId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match squad locked successfully",
        data: squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteSquad = async (req, res, next) => {
    try {
      const squad = await MatchSquadService.deleteSquad({
        squadId: req.params.squadId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match squad deleted successfully",
        data: squad,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllSquads = async (req, res, next) => {
    try {
      const result = await MatchSquadService.getAllSquads({
        filters: req.validated?.query || req.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match squads fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = MatchSquadController;
