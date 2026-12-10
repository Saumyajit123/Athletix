const PerformanceEjsService = require("../../services/EJS/performanceEjsService");

class PerformanceEjsController {
  static index = async (req, res, next) => {
    try {
      const result = await PerformanceEjsService.getList(req.user, req.query);

      return res.render("performances/index", {
        title: "Player Performance",
        page: "performances",
        activePage: "performances",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static createPage = async (req, res, next) => {
    try {
      const formData = await PerformanceEjsService.getFormData(req.user);

      return res.render("performances/create", {
        title: "Record Player Performance",
        page: "performances",
        activePage: "performances",
        user: req.user,
        formData,
        errors: [],
        formValues: {},
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res, next) => {
    try {
      await PerformanceEjsService.create(req.user, req.body);

      req.flash("success", "Player performance recorded successfully.");
      return res.redirect("/performances");
    } catch (error) {
      try {
        const formData = await PerformanceEjsService.getFormData(req.user);

        return res
          .status(error.statusCode || 400)
          .render("performances/create", {
            title: "Record Player Performance",
            page: "performances",
            activePage: "performances",
            user: req.user,
            formData,
            errors: [error.message],
            formValues: req.body,
          });
      } catch (renderError) {
        next(renderError);
      }
    }
  };

  static details = async (req, res, next) => {
    try {
      const performance = await PerformanceEjsService.getDetails(
        req.user,
        req.params.identifier,
      );

      return res.render("performances/details", {
        title: "Performance Details",
        page: "performances",
        activePage: "performances",
        user: req.user,
        performance,
        ratingPercentage:
          performance.rating != null ? Number(performance.rating) * 10 : 0,
      });
    } catch (error) {
      next(error);
    }
  };

  static editPage = async (req, res, next) => {
    try {
      const performance = await PerformanceEjsService.getEditData(
        req.user,
        req.params.identifier,
      );

      return res.render("performances/edit", {
        title: "Edit Performance",
        page: "performances",
        activePage: "performances",
        user: req.user,
        performance,
        errors: [],
      });
    } catch (error) {
      next(error);
    }
  };

  static update = async (req, res, next) => {
    try {
      await PerformanceEjsService.update(
        req.user,
        req.params.identifier,
        req.body,
      );

      req.flash("success", "Performance updated successfully.");
      return res.redirect(`/performances/${req.params.identifier}`);
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect(`/performances/${req.params.identifier}/edit`);
    }
  };

  static delete = async (req, res, next) => {
    try {
      await PerformanceEjsService.delete(req.user, req.params.identifier);

      req.flash("success", "Performance record deleted successfully.");
      return res.redirect("/performances");
    } catch (error) {
      req.flash("error", error.message);
      return res.redirect("/performances");
    }
  };
}

module.exports = PerformanceEjsController;
