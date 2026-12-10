const ManagerService = require("../../services/managerService");

class ManagerController {
  static getPendingUsers = async (req, res, next) => {
    try {
      const users = await ManagerService.getPendingUsers(req.user._id);

      return res.status(200).json({
        success: true,
        message: "Pending Coaches and Players fetched successfully",
        count: users.length,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllAssignedUsers = async (req, res, next) => {
    try {
      const users = await ManagerService.getAllAssignedUsers(req.user._id);

      return res.status(200).json({
        success: true,
        message: "Assigned users fetched successfully",
        count: users.length,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewUser = async (req, res, next) => {
    try {
      const user = await ManagerService.reviewUser({
        userId: req.params.userId,
        managerId: req.user._id,
        status: req.body.status,
        rejectionReason: req.body.rejectionReason,
      });

      return res.status(200).json({
        success: true,
        message: `${user.role} ${req.body.status.toLowerCase()} successfully`,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  static getApprovedCoaches = async (req, res, next) => {
    try {
      const coaches = await ManagerService.getApprovedCoaches(req.user._id);

      return res.status(200).json({
        success: true,
        message: "Approved Coaches fetched successfully",
        count: coaches.length,
        data: coaches,
      });
    } catch (error) {
      next(error);
    }
  };

  static getApprovedPlayers = async (req, res, next) => {
    try {
      const players = await ManagerService.getApprovedPlayers(req.user._id);

      return res.status(200).json({
        success: true,
        message: "Approved Players fetched successfully",
        count: players.length,
        data: players,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ManagerController;
