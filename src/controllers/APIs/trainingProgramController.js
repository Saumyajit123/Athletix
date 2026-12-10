const TrainingProgramService = require("../../services/trainingProgramService");

class TrainingProgramController {
  static createProgram = async (req, res, next) => {
    try {
      const program = await TrainingProgramService.createProgram({
        data: req.validated.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Training program created and awaiting approval",
        data: program,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllPrograms = async (req, res, next) => {
    try {
      const result = await TrainingProgramService.getAllPrograms({
        ...req.validated.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training programs fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getProgramById = async (req, res, next) => {
    try {
      const program = await TrainingProgramService.getProgramById({
        identifier: req.validated.params.identifier,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training program fetched successfully",
        data: program,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateProgram = async (req, res, next) => {
    try {
      const program = await TrainingProgramService.updateProgram({
        programId: req.validated.params.programId,
        data: req.validated.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training program updated successfully",
        data: program,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewProgram = async (req, res, next) => {
    try {
      const program = await TrainingProgramService.reviewProgram({
        programId: req.validated.params.programId,
        status: req.validated.body.status,
        rejectionReason: req.validated.body.rejectionReason,
        userId: req.user._id,
      });

      return res.status(200).json({
        success: true,
        message: `Training program ${program.approvalStatus.toLowerCase()} successfully`,
        data: program,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteProgram = async (req, res, next) => {
    try {
      const program = await TrainingProgramService.deleteProgram({
        programId: req.validated.params.programId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Training program deleted successfully",
        data: program,
      });
    } catch (error) {
      next(error);
    }
  };

  static enrollPlayer = async (req, res, next) => {
    try {
      const result = await TrainingProgramService.playerEnrollment({
        programId: req.validated.params.programId,
        playerId: req.user._id,
      });

      return res.status(201).json({
        success: true,
        message:
          result.enrollment.status === "WAITLISTED"
            ? "Program capacity reached. You have been waitlisted."
            : "Enrollment request submitted successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewEnrollment = async (req, res, next) => {
    try {
      const enrollment = await TrainingProgramService.reviewEnrollment({
        programId: req.validated.params.programId,
        playerId: req.validated.params.playerId,
        status: req.validated.body.status,
        rejectionReason: req.validated.body.rejectionReason,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: `Enrollment ${enrollment.status.toLowerCase()} successfully`,
        data: enrollment,
      });
    } catch (error) {
      next(error);
    }
  };

  static getProgramPlayers = async (req, res, next) => {
    try {
      const result = await TrainingProgramService.getProgramPlayers({
        programId: req.validated.params.programId,
        userId: req.user._id,
        role: req.user.role,
        page: req.validated.query.page,
        limit: req.validated.query.limit,
        status: req.validated.query.status,
      });

      return res.status(200).json({
        success: true,
        message: "Program players fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TrainingProgramController;
