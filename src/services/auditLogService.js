const mongoose = require("mongoose");

const AuditLog = require("../models/auditLog");
const User = require("../models/user");
const ApiError = require("../utils/apiError");

class AuditLogService {
  static createAuditLog = async ({
    actorId,
    actorRole,
    action,
    resource,
    resourceId = null,
    description = null,
    oldData = null,
    newData = null,
    ipAddress = null,
    userAgent = null,
    status = "SUCCESS",
  }) => {
    if (!actorId) {
      return null;
    }

    return AuditLog.create({
      actorId,
      actorRole,
      action,
      resource,
      resourceId,
      description,
      oldData,
      newData,
      ipAddress,
      userAgent,
      status,
    });
  };

  static buildFilter = ({
    actorId,
    action,
    resource,
    resourceId,
    status,
    startDate,
    endDate,
  }) => {
    const filter = {};

    if (actorId) {
      filter.actorId = actorId;
    }

    if (action) {
      filter.action = action.toUpperCase();
    }

    if (resource) {
      filter.resource = resource.toUpperCase();
    }

    if (resourceId) {
      filter.resourceId = resourceId;
    }

    if (status) {
      filter.status = status;
    }

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }

      if (endDate) {
        filter.createdAt.$lte = new Date(endDate);
      }
    }

    return filter;
  };

  static getAllAuditLogs = async ({
    page = 1,
    limit = 10,
    actorId,
    action,
    resource,
    resourceId,
    status,
    startDate,
    endDate,
    sort = "newest",
  }) => {
    const filter = this.buildFilter({
      actorId,
      action,
      resource,
      resourceId,
      status,
      startDate,
      endDate,
    });

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
    };

    const skip = (Number(page) - 1) * Number(limit);

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort(sortOptions[sort] || sortOptions.newest)
        .skip(skip)
        .limit(Number(limit))
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  };

  static getAuditLogById = async (identifier) => {
    if (!mongoose.Types.ObjectId.isValid(identifier)) {
      throw new ApiError(400, "Invalid audit log ID");
    }

    const log = await AuditLog.findById(identifier).lean();

    if (!log) {
      throw new ApiError(404, "Audit log not found");
    }

    return log;
  };

  static getUserActivity = async ({
    userId,
    page = 1,
    limit = 10,
    sort = "newest",
  }) => {
    const user = await User.findOne({
      _id: userId,
      isDeleted: { $ne: true },
    }).select("_id");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    return this.getAllAuditLogs({
      actorId: userId,
      page,
      limit,
      sort,
    });
  };
}

module.exports = AuditLogService;
