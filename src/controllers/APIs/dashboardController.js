const DashboardService = require("../../services/dashboardService");

class DashboardController {
  static getAdminDashboard = async (req, res, next) => {
    try {
      const dashboard = await DashboardService.getAdminDashboard();

      return res.status(200).json({
        success: true,
        message: "Admin dashboard data fetched successfully",
        data: dashboard,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = DashboardController;
