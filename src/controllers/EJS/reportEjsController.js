const ReportEjsService = require("../../services/EJS/reportEjsService");

class ReportEjsController {
  static index = async (req, res, next) => {
    try {
      const report = await ReportEjsService.getDashboardReport();

      return res.render("reports/index", {
        title: "Reports & Analytics",
        page: "dashboard",
        activePage: "reports",
        user: req.user,
        report,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ReportEjsController;
