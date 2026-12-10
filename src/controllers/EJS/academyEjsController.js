const AcademyEjsService = require("../../services/EJS/academyEjsService");

const sports = [
  "FOOTBALL",
  "CRICKET",
  "BASKETBALL",
  "BADMINTON",
  "TENNIS",
  "SWIMMING",
  "RELAY RACE",
];

class AcademyEjsController {
  static index = async (req, res, next) => {
    try {
      const filters = res.locals.validatedData?.query || req.query;

      const result = await AcademyEjsService.getAcademies(filters, req.user);

      return res.render("academies/index", {
        title: "Academies | Athletix",
        page: "academies",
        activePage: "academies",
        user: req.user,
        ...result,
        success: req.query.success || null,
      });
    } catch (error) {
      next(error);
    }
  };

  static createForm = async (req, res, next) => {
    try {
      const { managers } = await AcademyEjsService.getFormData();

      return res.render("academies/form", {
        title: "Create Academy | Athletix",
        page: "academies",
        activePage: "academies",
        user: req.user,
        academy: null,
        managers,
        sports,
        formAction: "/academies/create",
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res, next) => {
    try {
      const data = res.locals.validatedData?.body || req.body;

      await AcademyEjsService.createAcademy(data, req.user);

      return res.redirect("/academies?success=created");
    } catch (error) {
      next(error);
    }
  };

  static details = async (req, res, next) => {
    try {
      const result = await AcademyEjsService.getAcademyDetails(
        req.params.academyId,
        req.user,
      );

      return res.render("academies/details", {
        title: `${result.academy.name} | Athletix`,
        page: "academies",
        activePage: "academies",
        user: req.user,
        success: req.query.success || null,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static editForm = async (req, res, next) => {
    try {
      const result = await AcademyEjsService.getAcademyDetails(
        req.params.academyId,
        req.user,
      );

      const { managers } = await AcademyEjsService.getFormData();

      return res.render("academies/form", {
        title: "Edit Academy | Athletix",
        page: "academies",
        activePage: "academies",
        user: req.user,
        academy: result.academy,
        managers,
        sports,
        formAction: `/academies/update/${result.academy._id}`,
      });
    } catch (error) {
      next(error);
    }
  };

  static update = async (req, res, next) => {
    try {
      const data = res.locals.validatedData?.body || req.body;

      await AcademyEjsService.updateAcademy(
        req.params.academyId,
        data,
        req.user,
      );

      return res.redirect(`/academies/${req.params.academyId}?success=updated`);
    } catch (error) {
      next(error);
    }
  };

  static review = async (req, res, next) => {
    try {
      const data = res.locals.validatedData?.body || req.body;

      await AcademyEjsService.reviewAcademy(
        req.params.academyId,
        data,
        req.user,
      );

      return res.redirect(
        `/academies/${req.params.academyId}?success=reviewed`,
      );
    } catch (error) {
      next(error);
    }
  };

  static delete = async (req, res, next) => {
    try {
      await AcademyEjsService.deleteAcademy(req.params.academyId, req.user);

      return res.redirect("/academies?success=deleted");
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AcademyEjsController;
