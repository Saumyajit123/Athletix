const TrainingSessionEjsService = require("../../services/EJS/trainingSessionEjsService");

class TrainingSessionEjsController {
  static prepareSessionData = (body) => {
    const { sessionDate, startTime, endTime, objectives, ...rest } = body;

    const startAt = new Date(`${sessionDate}T${startTime}:00.000Z`);

    const endAt = new Date(`${sessionDate}T${endTime}:00.000Z`);

    const durationMinutes = Math.round(
      (endAt.getTime() - startAt.getTime()) / 60000,
    );

    const objectiveList = Array.isArray(objectives)
      ? objectives
      : String(objectives || "")
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean);

    return {
      ...rest,
      objectives: objectiveList,
      sessionDate: new Date(`${sessionDate}T00:00:00.000Z`),
      startAt,
      endAt,
      durationMinutes,
    };
  };

  static getTimeValue = (date) => {
    if (!date) return "";

    return new Date(date).toISOString().slice(11, 16);
  };

  static getDateValue = (date) => {
    if (!date) return "";

    return new Date(date).toISOString().slice(0, 10);
  };

  static index = async (req, res, next) => {
    try {
      const filters = res.locals.validatedData?.query || req.query;

      const result = await TrainingSessionEjsService.getSessions(
        filters,
        req.user,
      );

      return res.render("training/sessions/index", {
        title: "Training Sessions | Athletix",
        page: "training-sessions",
        activePage: "training-sessions",
        user: req.user,
        success: req.query.success || null,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static createForm = async (req, res, next) => {
    try {
      const { programs, coaches } = await TrainingSessionEjsService.getFormData(
        req.user,
      );

      return res.render("training/sessions/form", {
        title: "Create Training Session | Athletix",
        page: "training-sessions",
        activePage: "training-sessions",
        user: req.user,
        session: null,
        programs,
        coaches,
        formAction: "/training/sessions/create",
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res, next) => {
    try {
      const body = res.locals.validatedData?.body || req.body;
      const data = this.prepareSessionData(body);

      await TrainingSessionEjsService.createSession(data, req.user);

      return res.redirect("/training/sessions?success=created");
    } catch (error) {
      next(error);
    }
  };

  static details = async (req, res, next) => {
    try {
      const session = await TrainingSessionEjsService.getSessionDetails(
        req.params.sessionId,
        req.user,
      );

      return res.render("training/sessions/details", {
        title: `${session.sessionTitle} | Athletix`,
        page: "training-sessions",
        activePage: "training-sessions",
        user: req.user,
        session,
        success: req.query.success || null,
      });
    } catch (error) {
      next(error);
    }
  };

  static editForm = async (req, res, next) => {
    try {
      const session = await TrainingSessionEjsService.getSessionDetails(
        req.params.sessionId,
        req.user,
      );

      const { programs, coaches } = await TrainingSessionEjsService.getFormData(
        req.user,
      );

      return res.render("training/sessions/form", {
        title: "Edit Training Session | Athletix",
        page: "training-sessions",
        activePage: "training-sessions",
        user: req.user,
        session,
        programs,
        coaches,
        formAction: `/training/sessions/update/${session._id}`,
      });
    } catch (error) {
      next(error);
    }
  };

  static update = async (req, res, next) => {
    try {
      const body = res.locals.validatedData?.body || req.body;
      const data = this.prepareSessionData(body);

      await TrainingSessionEjsService.updateSession(
        req.params.sessionId,
        data,
        req.user,
      );

      return res.redirect(
        `/training/sessions/${req.params.sessionId}?success=updated`,
      );
    } catch (error) {
      next(error);
    }
  };

  static updateStatus = async (req, res, next) => {
    try {
      const body = res.locals.validatedData?.body || req.body;

      await TrainingSessionEjsService.updateSessionStatus(
        req.params.sessionId,
        body,
        req.user,
      );

      return res.redirect(
        `/training/sessions/${req.params.sessionId}?success=status`,
      );
    } catch (error) {
      next(error);
    }
  };

  static delete = async (req, res, next) => {
    try {
      await TrainingSessionEjsService.deleteSession(
        req.params.sessionId,
        req.user,
      );

      return res.redirect("/training/sessions?success=deleted");
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TrainingSessionEjsController;
