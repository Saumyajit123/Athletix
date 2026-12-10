const SportsEventEjsService = require("../../services/EJS/sportsEventEjsService");

class SportsEventEjsController {
  static getFlashMessages = (req) => ({
    successMessages: req.flash("success"),
    errorMessages: req.flash("error"),
  });

  static normalizeEventBody = (body) => {
    const data = { ...body };

    data.requirements = String(data.requirementsText || "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

    delete data.requirementsText;

    if (data.ageLimit) {
      if (data.ageLimit.minimum === "") {
        delete data.ageLimit.minimum;
      }

      if (data.ageLimit.maximum === "") {
        delete data.ageLimit.maximum;
      }

      if (
        data.ageLimit.minimum === undefined &&
        data.ageLimit.maximum === undefined
      ) {
        delete data.ageLimit;
      }
    }

    return data;
  };

  static getDashboard = async (req, res, next) => {
    try {
      const data = await SportsEventEjsService.getEvents(req.query, req.user);

      return res.render("sports-events/index", {
        title: "Sports Events",
        activePage: "sports-events",
        user: req.user,
        ...data,
        ...SportsEventEjsController.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static getCreateForm = async (req, res, next) => {
    try {
      const academies = await SportsEventEjsService.getAcademies(req.user);

      return res.render("sports-events/form", {
        title: "Create Sports Event",
        activePage: "sports-events",
        user: req.user,
        event: null,
        academies,
        isEdit: false,
        formAction: "/sports-events/create",
        csrfToken: res.locals.csrfToken,
        ...SportsEventEjsController.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static createEvent = async (req, res) => {
    try {
      const eventData = SportsEventEjsController.normalizeEventBody(req.body);

      await SportsEventEjsService.createEvent(eventData, req.user);

      req.flash(
        "success",
        "Sports event created successfully and submitted for approval.",
      );

      return res.redirect("/sports-events");
    } catch (error) {
      req.flash("error", error.message || "Unable to create sports event.");

      return res.redirect("/sports-events/create");
    }
  };

  static getEditForm = async (req, res, next) => {
    try {
      const [eventData, academies] = await Promise.all([
        SportsEventEjsService.getEventDetails(req.params.eventId, req.user),
        SportsEventEjsService.getAcademies(req.user),
      ]);

      return res.render("sports-events/form", {
        title: "Edit Sports Event",
        activePage: "sports-events",
        user: req.user,
        event: eventData.event,
        academies,
        isEdit: true,
        formAction: `/sports-events/edit/${req.params.eventId}`,
        csrfToken: res.locals.csrfToken,
        ...SportsEventEjsController.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static updateEvent = async (req, res) => {
    try {
      const eventData = SportsEventEjsController.normalizeEventBody(req.body);

      await SportsEventEjsService.updateEvent(
        req.params.eventId,
        eventData,
        req.user,
      );

      req.flash(
        "success",
        "Sports event updated successfully and submitted for approval.",
      );

      return res.redirect("/sports-events");
    } catch (error) {
      req.flash("error", error.message || "Unable to update sports event.");

      return res.redirect(`/sports-events/event/${req.params.eventId}/edit`);
    }
  };

  static getEventDetails = async (req, res, next) => {
    try {
      const data = await SportsEventEjsService.getEventDetails(
        req.params.eventId,
        req.user,
      );

      return res.render("sports-events/details", {
        title: "Sports Event Details",
        activePage: "sports-events",
        user: req.user,
        ...data,
        ...SportsEventEjsController.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewEvent = async (req, res) => {
    try {
      await SportsEventEjsService.reviewEvent(
        req.params.eventId,
        req.body,
        req.user,
      );

      req.flash("success", "Sports event review submitted successfully.");

      return res.redirect(`/sports-events/event/${req.params.eventId}`);
    } catch (error) {
      req.flash("error", error.message || "Unable to review sports event.");

      return res.redirect(`/sports-events/event/${req.params.eventId}`);
    }
  };

  static deleteEvent = async (req, res) => {
    try {
      await SportsEventEjsService.deleteEvent(req.params.eventId, req.user);

      req.flash("success", "Sports event deleted successfully.");

      return res.redirect("/sports-events");
    } catch (error) {
      req.flash("error", error.message || "Unable to delete sports event.");

      return res.redirect("/sports-events");
    }
  };

  static registerPlayer = async (req, res) => {
    try {
      await SportsEventEjsService.registerPlayer(
        req.params.eventId,
        req.body,
        req.user,
      );

      req.flash("success", "Registration submitted successfully.");

      return res.redirect("/sports-events/my-registrations");
    } catch (error) {
      req.flash("error", error.message || "Unable to register for this event.");

      return res.redirect(`/sports-events/event/${req.params.eventId}`);
    }
  };

  static getParticipants = async (req, res, next) => {
    try {
      const [data, eventData] = await Promise.all([
        SportsEventEjsService.getParticipantsForPage(
          req.params.eventId,
          req.query,
          req.user,
        ),
        SportsEventEjsService.getEventDetails(req.params.eventId, req.user),
      ]);

      return res.render("sports-events/participants", {
        title: "Event Participants",
        activePage: "sports-events",
        user: req.user,
        ...data,
        event: eventData.event,

        filters: {
          ...(data.filters || {}),
          ...req.query,
        },

        pagination: data.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
        },

        participants: data.participants || [],

        ...SportsEventEjsController.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewRegistration = async (req, res) => {
    try {
      await SportsEventEjsService.reviewRegistration(
        req.params.eventId,
        req.params.playerId,
        req.body,
        req.user,
      );

      req.flash("success", "Player registration reviewed successfully.");

      return res.redirect(
        `/sports-events/event/${req.params.eventId}/participants`,
      );
    } catch (error) {
      req.flash("error", error.message || "Unable to review registration.");

      return res.redirect(
        `/sports-events/event/${req.params.eventId}/participants`,
      );
    }
  };

  static getMyRegistrations = async (req, res, next) => {
    try {
      const data = await SportsEventEjsService.getPlayerRegistrations(
        req.user,
        req.query,
      );

      return res.render("sports-events/my-registrations", {
        title: "My Event Registrations",
        activePage: "sports-events",
        user: req.user,
        ...data,
        ...SportsEventEjsController.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static cancelRegistration = async (req, res) => {
    try {
      await SportsEventEjsService.cancelRegistration(
        req.params.eventId,
        req.user,
      );

      req.flash("success", "Event registration cancelled successfully.");

      return res.redirect("/sports-events/my-registrations");
    } catch (error) {
      req.flash("error", error.message || "Unable to cancel registration.");

      return res.redirect("/sports-events/my-registrations");
    }
  };
}

module.exports = SportsEventEjsController;
