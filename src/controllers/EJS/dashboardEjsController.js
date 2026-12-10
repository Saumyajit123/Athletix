const DashboardEjsService = require("../../services/EJS/dashboardEjsService");

class DashboardEjsController {
  static dashboard = async (req, res, next) => {
    try {
      const dashboardData = await DashboardEjsService.getDashboard(req.user);

      const dashboardPages = {
        ADMIN: "dashboard/admin",
        MANAGER: "dashboard/manager",
        COACH: "dashboard/coach",
        PLAYER: "dashboard/player",
      };

      return res.render(dashboardPages[req.user.role], {
        title: `${req.user.role} Dashboard`,
        page: "dashboard",
        activePage: "overview",
        user: req.user,
        dashboard: dashboardData,
      });
    } catch (error) {
      next(error);
    }
  };

  static adminDashboard = async (req, res, next) => {
    try {
      const dashboard = await DashboardEjsService.getAdminDashboard();

      return res.render("dashboard/admin", {
        title: "Admin Dashboard",
        page: "dashboard",
        activePage: "overview",
        user: req.user,
        dashboard,
      });
    } catch (error) {
      next(error);
    }
  };

  static managerDashboard = async (req, res, next) => {
    try {
      const dashboard = await DashboardEjsService.getManagerDashboard(
        req.user._id,
      );

      return res.render("dashboard/manager", {
        title: "Manager Dashboard",
        page: "dashboard",
        activePage: "overview",
        user: req.user,
        dashboard,
      });
    } catch (error) {
      next(error);
    }
  };

  static coachDashboard = async (req, res, next) => {
    try {
      const dashboard = await DashboardEjsService.getCoachDashboard(
        req.user._id,
      );

      return res.render("dashboard/coach", {
        title: "Coach Dashboard",
        page: "dashboard",
        activePage: "overview",
        user: req.user,
        dashboard,
      });
    } catch (error) {
      next(error);
    }
  };

  static playerDashboard = async (req, res, next) => {
    try {
      const dashboard = await DashboardEjsService.getPlayerDashboard(
        req.user._id,
      );

      return res.render("dashboard/player", {
        title: "Player Dashboard",
        page: "dashboard",
        activePage: "overview",
        user: req.user,
        dashboard,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = DashboardEjsController;
