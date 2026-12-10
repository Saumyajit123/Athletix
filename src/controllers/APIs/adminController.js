const AdminService = require("../../services/adminService");

class AdminController {
  static getPendingManagers = async (req, res, next) => {
    try {
      const managers = await AdminService.getPendingManagers();

      return res.status(200).json({
        success: true,
        message: "Pending Managers fetched successfully",
        count: managers.length,
        data: managers,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewManager = async (req, res, next) => {
    try {
      const manager = await AdminService.reviewManager({
        managerId: req.params.managerId,
        adminId: req.user._id,
        status: req.body.status,
        rejectionReason: req.body.rejectionReason,
      });

      return res.status(200).json({
        success: true,
        message: `Manager ${req.body.status.toLowerCase()} successfully`,
        data: manager,
      });
    } catch (error) {
      next(error);
    }
  };

  static getApprovedManagers = async (req, res, next) => {
    try {
      const managers = await AdminService.getApprovedManagers();

      return res.status(200).json({
        success: true,
        message: "Approved Managers fetched successfully",
        count: managers.length,
        data: managers,
      });
    } catch (error) {
      next(error);
    }
  };

  static assignManager = async (req, res, next) => {
    try {
      const user = await AdminService.assignManager({
        userId: req.params.userId,
        managerId: req.body.managerId,
      });

      return res.status(200).json({
        success: true,
        message: "Manager assigned successfully",
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  static getUnassignedUsers = async (req, res, next) => {
    try {
      const users = await AdminService.getUnassignedUsers();

      return res.status(200).json({
        success: true,
        message: "Unassigned users fetched successfully",
        count: users.length,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AdminController;
