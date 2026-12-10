const SportsEventAnalyticsEjsService = require("../../services/EJS/sportsEventAnalyticsEjsService");

class SportsEventAnalyticsEjsController {
  static getFlashMessages = (req) => ({
    successMessages: req.flash("success"),
    errorMessages: req.flash("error"),
  });

  static getDashboard = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsEjsService.getDashboard(
        req.query || {},
        req.user,
      );

      return res.render("sports-event-analytics/index", {
        title: "Sports Event Analytics",
        page: "sports-event-analytics",
        activePage: "sports-event-analytics",
        user: req.user,
        csrfToken: res.locals.csrfToken,

        // Event and registration overview
        overview: {
          events: data.overview?.events || {},
          registrations: data.overview?.registrations || {},
        },

        registrations: data.overview?.registrations || {},

        // Revenue
        revenue: data.revenue || {
          totalEvents: 0,
          totalParticipants: 0,
          estimatedRevenue: 0,
          averageFee: 0,
        },

        // Analytics tables
        sports: data.sports || [],
        eventTypes: data.eventTypes || [],
        popularEvents: data.popularEvents || [],
        trends: data.trends || [],

        // Academy filter and pagination
        academies: data.academies || [],
        pagination: data.pagination || {},
        filters: data.filters || {},

        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static getEventAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsEjsService.getEventAnalytics(
        req.params.eventId,
        req.user,
      );

      return res.render("sports-event-analytics/event", {
        title: "Event Analytics",
        activePage: "sports-event-analytics",
        user: req.user,
        ...data,
        csrfToken: res.locals.csrfToken,
        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static getAcademyAnalytics = async (req, res, next) => {
    try {
      const data = await SportsEventAnalyticsEjsService.getAcademyAnalytics(
        req.params.academyId,
        req.query || {},
        req.user,
      );

      return res.render("sports-event-analytics/academy", {
        title: "Academy Event Analytics",
        activePage: "sports-event-analytics",
        user: req.user,
        ...data,
        filters: req.query || {},
        csrfToken: res.locals.csrfToken,
        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = SportsEventAnalyticsEjsController;
