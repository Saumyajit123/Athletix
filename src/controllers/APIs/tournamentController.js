const TournamentService = require("../../services/tournamentService");

class TournamentController {
  static async createTournament(req, res, next) {
    try {
      const tournament = await TournamentService.createTournament(
        req.body,
        req.user._id,
      );

      return res.status(201).json({
        success: true,
        message: "Tournament created successfully",
        data: tournament,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAllTournaments(req, res, next) {
    try {
      const query = req.validated?.query || req.query;

      const result = await TournamentService.getAllTournament(query);

      return res.status(200).json({
        success: true,
        message: "Tournaments fetched successfully",
        data: result.tournaments,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getTournamentBySlug(req, res, next) {
    try {
      const slug = req.validated?.params?.slug || req.params.slug;

      const tournament = await TournamentService.getTournamentBySlug(slug);

      return res.status(200).json({
        success: true,
        message: "Tournament fetched successfully",
        data: tournament,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateTournament(req, res, next) {
    try {
      const tournament = await TournamentService.updateTournament({
        tournamentId:
          req.validated?.params?.tournamentId || req.params.tournamentId,
        managerId: req.user._id,
        data: req.validated?.body || req.body,
      });

      return res.status(200).json({
        success: true,
        message: "Tournament updated successfully",
        data: tournament,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteTournament(req, res, next) {
    try {
      await TournamentService.deleteTournament({
        tournamentId: req.params.tournamentId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Tournament deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }

  static async reviewTournament(req, res, next) {
    try {
      const tournament = await TournamentService.reviewTournament({
        tournamentId: req.params.tournamentId,
        managerId: req.user._id,
        role: req.user.role,
        status: req.body.status,
        rejectionReason: req.body.rejectionReason,
      });

      return res.status(200).json({
        success: true,
        message: `Tournament ${req.body.status.toLowerCase()} successfully`,
        data: tournament,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TournamentController;
