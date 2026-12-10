const TournamentEjsService = require("../../services/EJS/tournamentEjsService");

class TournamentEjsController {
  // Get all tournaments
  static getIndex = async (req, res, next) => {
    try {
      const result = await TournamentEjsService.getTournamentList(
        req.user,
        req.query,
      );

      return res.render("tournaments/index", {
        title: "Tournament Management",
        page: "tournaments",
        activePage: "tournaments",
        user: req.user,
        ...result,
        query: req.query,
      });
    } catch (error) {
      next(error);
    }
  };

  // Render create tournament page
  static getCreate = async (req, res, next) => {
    try {
      const formData = await TournamentEjsService.getFormData();

      return res.render("tournaments/create", {
        title: "Create Tournament",
        page: "tournaments",
        activePage: "tournaments",
        user: req.user,
        formData,
        errors: [],
        formDataValues: {},
      });
    } catch (error) {
      next(error);
    }
  };

  // Create tournament
  static postCreate = async (req, res, next) => {
    try {
      await TournamentEjsService.createTournament(req.user, req.body);

      req.flash(
        "success",
        "Tournament submitted successfully for Admin approval.",
      );

      return res.redirect("/tournaments");
    } catch (error) {
      try {
        const formData = await TournamentEjsService.getFormData();

        return res
          .status(error.statusCode || 400)
          .render("tournaments/create", {
            title: "Create Tournament",
            page: "tournaments",
            activePage: "tournaments",
            user: req.user,
            formData,
            errors: [error.message],
            formDataValues: req.body,
          });
      } catch (renderError) {
        next(renderError);
      }
    }
  };

  // Get tournament details
  static getDetails = async (req, res, next) => {
    try {
      const tournament = await TournamentEjsService.getTournamentDetails(
        req.user,
        req.params.identifier,
      );

      return res.render("tournaments/details", {
        title: tournament.name,
        page: "tournaments",
        activePage: "tournaments",
        user: req.user,
        tournament,
      });
    } catch (error) {
      next(error);
    }
  };

  // Render edit tournament page
  static getEdit = async (req, res, next) => {
    try {
      const tournament = await TournamentEjsService.getTournamentDetails(
        req.user,
        req.params.identifier,
      );

      const formData = await TournamentEjsService.getFormData();

      return res.render("tournaments/edit", {
        title: "Edit Tournament",
        page: "tournaments",
        activePage: "tournaments",
        user: req.user,
        tournament,
        formData,
        errors: [],
      });
    } catch (error) {
      next(error);
    }
  };

  // Update tournament
  static postUpdate = async (req, res, next) => {
    try {
      const tournament = await TournamentEjsService.updateTournament(
        req.user,
        req.params.identifier,
        req.body,
      );

      req.flash("success", "Tournament updated successfully.");

      return res.redirect(`/tournaments/${tournament.slug}`);
    } catch (error) {
      req.flash("error", error.message);

      return res.redirect(`/tournaments/${req.params.identifier}/edit`);
    }
  };

  // Approve or reject tournament
  static postReview = async (req, res, next) => {
    try {
      const tournament = await TournamentEjsService.reviewTournament(
        req.user,
        req.params.identifier,
        req.body,
      );

      const status = String(req.body.status || "").toUpperCase();

      if (status === "APPROVED") {
        req.flash("success", "Tournament approved successfully.");
      } else if (status === "REJECTED") {
        req.flash("warning", "Tournament rejected successfully.");
      } else {
        req.flash("success", "Tournament review submitted successfully.");
      }

      return res.redirect(`/tournaments/${tournament.slug}`);
    } catch (error) {
      req.flash("error", error.message);

      return res.redirect(`/tournaments/${req.params.identifier}`);
    }
  };
}

module.exports = TournamentEjsController;
