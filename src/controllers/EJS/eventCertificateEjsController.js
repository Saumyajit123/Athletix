const EventCertificateEjsService = require("../../services/EJS/eventCertificateEjsService");

class EventCertificateEjsController {
  static getFlashMessages = (req) => ({
    successMessages: req.flash("success"),
    errorMessages: req.flash("error"),
  });

  static getIndex = async (req, res, next) => {
    try {
      const data = await EventCertificateEjsService.getCertificates(
        req.query || {},
        req.user,
      );

      const academies = await EventCertificateEjsService.getAcademies(req.user);

      return res.render("event-certificates/index", {
        title: "Event Certificates",
        activePage: "event-certificates",
        user: req.user,
        certificates: data.certificates || [],
        pagination: data.pagination || {},
        filters: data.filters || {},
        academies: academies || [],
        csrfToken: res.locals.csrfToken,
        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static getCreateForm = async (req, res, next) => {
    try {
      const data = await EventCertificateEjsService.getCreateFormData(
        req.user,
        req.query.eventId,
      );

      return res.render("event-certificates/form", {
        title: "Issue Event Certificate",
        activePage: "event-certificates",
        user: req.user,
        ...data,
        csrfToken: res.locals.csrfToken,
        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static createCertificate = async (req, res, next) => {
    try {
      await EventCertificateEjsService.createCertificate(req.body, req.user);

      req.flash("success", "Certificate issued successfully.");
      return res.redirect("/event-certificates");
    } catch (error) {
      req.flash("error", error.message || "Unable to issue certificate.");
      return res.redirect("/event-certificates/create");
    }
  };

  static getDetails = async (req, res, next) => {
    try {
      const certificate =
        await EventCertificateEjsService.getCertificateDetails(
          req.params.certificateId,
          req.user,
        );

      return res.render("event-certificates/details", {
        title: "Certificate Details",
        activePage: "event-certificates",
        user: req.user,
        certificate,
        csrfToken: res.locals.csrfToken,
        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static revokeCertificate = async (req, res, next) => {
    try {
      await EventCertificateEjsService.revokeCertificate(
        req.params.certificateId,
        req.body.reason,
        req.user,
      );

      req.flash("success", "Certificate revoked successfully.");
      return res.redirect(
        `/event-certificates/certificate/${req.params.certificateId}`,
      );
    } catch (error) {
      req.flash("error", error.message || "Unable to revoke certificate.");
      return res.redirect(
        `/event-certificates/certificate/${req.params.certificateId}`,
      );
    }
  };

  static getMyCertificates = async (req, res, next) => {
    try {
      const data = await EventCertificateEjsService.getPlayerCertificates(
        req.user._id,
        req.query || {},
        req.user,
      );

      return res.render("event-certificates/my-certificates", {
        title: "My Certificates",
        activePage: "event-certificates",
        user: req.user,
        certificates: data.certificates || [],
        pagination: data.pagination || {},
        csrfToken: res.locals.csrfToken,
        ...this.getFlashMessages(req),
      });
    } catch (error) {
      next(error);
    }
  };

  static verifyCertificate = async (req, res, next) => {
    try {
      const certificate = await EventCertificateEjsService.verifyCertificate(
        req.params.certificateId,
      );

      return res.render("event-certificates/verify", {
        title: "Verify Certificate",
        certificate,
      });
    } catch (error) {
      if (error.statusCode === 404) {
        return res.render("event-certificates/verify", {
          title: "Verify Certificate",
          certificate: null,
          errorMessage: "Certificate not found.",
        });
      }

      next(error);
    }
  };
}

module.exports = EventCertificateEjsController;
