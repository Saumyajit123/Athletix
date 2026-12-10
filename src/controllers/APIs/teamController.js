const TeamService = require("../../services/teamService");

class TeamController {
  static createTeam = async (req, res, next) => {
    try {
      const team = await TeamService.createTeam({
        coachId: req.user._id,
        ...(req.validated?.body || req.body),
      });

      return res.status(201).json({
        sucess: true,
        message: "Team created successfully",
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllTeams = async (req, res, next) => {
    try {
      const result = await TeamService.getAllTeams({
        userId: req.user._id,
        role: req.user.role,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Teams fetched successfully",
        data: result.teams,
        paginaton: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getTeamBySlugId = async (req, res, next) => {
    try {
      const item = await TeamService.getTeamIdentifier({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Team fetchedsuccessfully",
        data: item,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateTeam = async (req, res, next) => {
    try {
      const team = await TeamService.updateTeam({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        userId: req.user._id,
        role: req.user.role,
        data: req.validated?.body || req.body,
      });

      return res.status(200).json({
        success: true,
        message: "Team updated successfully",
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };

  static addPlayers = async (req, res, next) => {
    try {
      const team = await TeamService.addPlayers({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        userId: req.user._id,
        role: req.user.role,
        playerIds: req.validated?.body?.playerIds || req.body.playerIds,
      });

      return res.status(200).json({
        success: true,
        message: "Players added to team successfully",
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };

  static removePlayer = async (req, res, next) => {
    try {
      const team = await TeamService.removePlayer({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        coachId: req.user._id,
        playerId: req.validated?.params?.playerId || req.params.playerId,
      });

      return res.status(200).json({
        success: true,
        message: "Player removed from team successfully",
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteTeam = async (req, res, next) => {
    try {
      const team = await TeamService.deleteTeam({
        identifier: req.validated?.params?.identifier || req.params.identifier,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Team deleted successfully",
        data: team,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TeamController;
