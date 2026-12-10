const TrainingAttendanceEjsService = require("../../services/EJS/trainingAttendanceEjsService");

class TrainingAttendanceEjsController {
  static index = async (req, res, next) => {
    try {
      const filters = req.query;

      const result = await TrainingAttendanceEjsService.getAttendance(
        filters,
        req.user,
      );

      const sessions = await TrainingAttendanceEjsService.getSessions(
        { limit: 100 },
        req.user,
      );

      return res.render("training/attendance/index", {
        title: "Training Attendance | Athletix",
        page: "training-attendance",
        activePage: "training-attendance",
        user: req.user,
        success: req.query.success || null,
        sessions: sessions.sessions,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static sessions = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceEjsService.getSessions(
        req.query,
        req.user,
      );

      return res.render("training/attendance/sessions", {
        title: "Select Training Session | Athletix",
        page: "training-attendance",
        activePage: "training-attendance",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static markForm = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceEjsService.getMarkData(
        req.params.sessionId,
        req.user,
      );

      return res.render("training/attendance/mark", {
        title: "Mark Attendance | Athletix",
        page: "training-attendance",
        activePage: "training-attendance",
        user: req.user,

        session: result.session,
        enrolledPlayers: result.enrolledPlayers || [],
        players: result.enrolledPlayers || [],
      });
    } catch (error) {
      next(error);
    }
  };

  static save = async (req, res, next) => {
    try {
      const attendance = Array.isArray(req.body.attendance)
        ? req.body.attendance
        : [];

      await TrainingAttendanceEjsService.saveAttendance({
        sessionId: req.params.sessionId,
        attendance,
        user: req.user,
      });

      return res.redirect(
        `/training/attendance/session/${req.params.sessionId}?success=saved`,
      );
    } catch (error) {
      next(error);
    }
  };

  static sessionReport = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceEjsService.getSessionReport(
        req.params.sessionId,
        req.user,
      );

      return res.render("training/attendance/details", {
        title: "Session Attendance Report | Athletix",
        page: "training-attendance",
        activePage: "training-attendance",
        user: req.user,
        success: req.query.success || null,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static playerReport = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceEjsService.getPlayerReport(
        req.params.playerId,
        req.query.programId,
        req.user,
      );

      return res.render("training/attendance/player", {
        title: "Player Attendance History | Athletix",
        page: "training-attendance",
        activePage: "training-attendance",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TrainingAttendanceEjsController;
