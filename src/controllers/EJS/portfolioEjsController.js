const PortfolioEjsService = require("../../services/EJS/portfolioEjsService");

class PortfolioEjsController {
  static index = async (req, res, next) => {
    try {
      const portfolio = await PortfolioEjsService.getPortfolio(req.user);

      return res.render("portfolio/index", {
        title: "My Portfolio",
        page: "dashboard",
        activePage: "portfolio",
        user: req.user,
        portfolio,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = PortfolioEjsController;
