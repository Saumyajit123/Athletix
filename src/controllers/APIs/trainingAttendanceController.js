const TrainingAttendanceService = require("../../services/trainingAttendanceService");

class TrainingAttendanceController {
  static markAttendance = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceService.markAttendance({
        sessionId: req.body.sessionId,
        attendance: req.body.attendance,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Training attendance recorded successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllAttendance = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceService.getAllAttendance({
        filters: req.validated?.query || req.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Attendance fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateAttendance = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceService.updateAttendance({
        attendanceId:
          req.validated?.params?.attendanceId || req.params.attendanceId,
        data: req.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Attendance updated successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerAttendance = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceService.getPlayerAttendance({
        playerId: req.validated?.params?.playerId || req.params.playerId,
        programId: req.validated?.query?.programId || req.query.programId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Player attendance summary fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getSessionAttendanceReport = async (req, res, next) => {
    try {
      const result = await TrainingAttendanceService.getSessionAttendanceReport(
        {
          sessionId: req.validated?.params?.sessionId || req.params.sessionId,
          userId: req.user._id,
          role: req.user.role,
        },
      );

      return res.status(200).json({
        success: true,
        message: "Session attendance report fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TrainingAttendanceController;
