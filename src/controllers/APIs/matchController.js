const MatchService = require("../../services/matchService");

class MatchController {
  static createMatch = async (req, res, next) => {
    try {
      const match = await MatchService.createMatch({
        tournamentIdentifier:
          req.validated?.params?.tournamentIdentifier ||
          req.params.tournamentIdentifier,
        managerId: req.user._id,
        data: req.validated?.body || req.body,
      });

      return res.status(201).json({
        success: true,
        message: "Match scheduled successfully",
        data: match,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllMatches = async (req, res, next) => {
    try {
      const result = await MatchService.getAllMatches({
        userId: req.user._id,
        role: req.user.role,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Matches fetched successfully",
        data: result.matches,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getMatchByIdentifier = async (req, res, next) => {
    try {
      const match = await MatchService.getMatchIdentifier({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Match fetched successfully",
        data: match,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateMatch = async (req, res, next) => {
    try {
      const match = await MatchService.updateMatch({
        identifier: req.validated?.params?.identifier || req.params.identifier,

        managerId: req.user._id,

        data: req.validated?.body || req.body,
      });

      return res.status(200).json({
        success: true,
        message: "Match updated successfully",
        data: match,
      });
    } catch (error) {
      next(error);
    }
  };

  static startMatch = async (req, res, next) => {
    try {
      const match = await MatchService.startMatch({
        identifier: req.params.identifier,
        managerId: req.user._id,
      });

      return res.status(200).json({
        success: true,
        message: "Match started successfully",
        data: match,
      });
    } catch (error) {
      next(error);
    }
  };

  static completeMatch = async (req, res, next) => {
    try {
      const body = req.validated?.body || req.body;

      const match = await MatchService.completeMatch({
        identifier: req.params.identifier,
        managerId: req.user._id,
        scoreA: body.scoreA,
        scoreB: body.scoreB,
        resultSummary: body.resultSummary,
      });

      return res.status(200).json({
        success: true,
        message: "Match completed successfully",
        data: match,
      });
    } catch (error) {
      next(error);
    }
  };

  static changeMatchStatus = async (req, res, next) => {
    try {
      const body = req.validated?.body || req.body;

      const match = await MatchService.changeMatchStatus({
        identifier: req.params.identifier,
        managerId: req.user._id,
        status: body.status,
        statusReason: body.statusReason,
      });

      return res.status(200).json({
        success: true,
        message: `Match ${body.status.toLowerCase()} successfully`,
        data: match,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = MatchController;
