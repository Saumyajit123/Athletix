const AcademyService = require("../../services/academyService");

class AcademyController {
  static createAcademy = async (req, res, next) => {
    try {
      const academy = await AcademyService.createAcademy({
        data: req.validated.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(201).json({
        success: true,
        message: "Academy created successfully and awaiting approval",
        data: academy,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllAcademies = async (req, res, next) => {
    try {
      const result = await AcademyService.getAllAcademies({
        ...req.validated.query,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Academies fetched successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAcademyById = async (req, res, next) => {
    try {
      const academy = await AcademyService.getAcademyById({
        identifier: req.validated.params.academyId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Academy fetched successfully",
        data: academy,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateAcademy = async (req, res, next) => {
    try {
      const academy = await AcademyService.updateAcademy({
        academyId: req.validated.params.academyId,
        data: req.validated.body,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Academy updated successfully",
        data: academy,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewAcademy = async (req, res, next) => {
    try {
      const academy = await AcademyService.reviewAcademy({
        academyId: req.validated.params.academyId,
        status: req.validated.body.status,
        rejectionReason: req.validated.body.rejectionReason,
        userId: req.user._id,
      });

      return res.status(200).json({
        success: true,
        message: `Academy ${academy.approvalStatus.toLowerCase()} successfully`,
        data: academy,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteAcademy = async (req, res, next) => {
    try {
      const academy = await AcademyService.deleteAcademy({
        academyId: req.validated.params.academyId,
        userId: req.user._id,
        role: req.user.role,
      });

      return res.status(200).json({
        success: true,
        message: "Academy deleted successfully",
        data: academy,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AcademyController;
