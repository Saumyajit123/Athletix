const AuditLogService = require("../../services/auditLogService");

class AuditLogController {
  static getAllAuditLogs = async (req, res, next) => {
    try {
      const result = await AuditLogService.getAllAuditLogs({
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Audit logs fetched successfully",
        dat: result.logs,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAuditLogById = async (req, res, next) => {
    try {
      const { identifier } = req.validated?.params || req.params;

      const log = await AuditLogService.getAuditLogById(identifier);

      return res.status(200).json({
        success: true,
        message: "Audit log fetched successfully",
        data: log,
      });
    } catch (error) {
      next(error);
    }
  };

  static getMyActivity = async (req, res, next) => {
    try {
      const result = await AuditLogService.getUserActivity({
        userId: req.user._id,
        ...(req.validated?.query || req.query),
      });

      return res.status(200).json({
        success: true,
        message: "Your activity fetched successfully",
        data: result.logs,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuditLogController;
