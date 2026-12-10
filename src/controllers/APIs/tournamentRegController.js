const TournamentRegService = require("../../services/tournamentRegService");

class TournamentRegController {
  static async registerPlayer(req, res, next) {
    try {
      const registration = await TournamentRegService.registerPlayer({
        tournamentId: req.params.tournamentId,
        playerId: req.user._id,
      });

      return res.status(201).json({
        success: true,
        message: "Tournament registration submitted successfully",
        data: registration,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getRegistrations(req, res, next) {
    try {
      const result = await TournamentRegService.getRegistrations({
        tournamentId: req.params.tournamentId,
        managerId: req.user._id,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Tournament registrations fetched successfully",
        data: result.registrations,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  static async reviewRegistration(req, res, next) {
    try {
      const registration = await TournamentRegService.reviewRegistration({
        registrationId: req.params.registrationId,
        managerId: req.user._id,
        status: req.body.status,
        reviewNote: req.body.reviewNote,
      });

      return res.status(200).json({
        success: true,
        message: "Tournament registration reviewed successfully",
        data: registration,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TournamentRegController;
