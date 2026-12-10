const mongoose = require("mongoose");
const slugify = require("slugify");

const Academy = require("../models/academy");
const User = require("../models/user");
const ApiError = require("../utils/apiError");

class AcademyService {
  static generateSlug = async (name) => {
    const baseSlug = slugify(name, {
      lower: true,
      strict: true,
    });

    let slug = baseSlug;
    let counter = 1;

    while (await Academy.exists({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    return slug;
  };

  static findAcademy = async (identifier) => {
    const query = {
      isDeleted: false,
    };

    if (mongoose.Types.ObjectId.isValid(identifier)) {
      query.$or = [{ _id: identifier }, { slug: identifier }];
    } else {
      query.slug = identifier;
    }

    const academy = await Academy.findOne(query);

    if (!academy) {
      throw new ApiError(404, "Academy not found");
    }

    return academy;
  };

  static validateManager = async (managerId) => {
    if (!managerId) return null;

    const manager = await User.findOne({
      _id: managerId,
      role: "MANAGER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    });

    if (!manager) {
      throw new ApiError(400, "Invalid or inactive academy manager");
    }

    return manager;
  };

  static createAcademy = async ({ data, userId, role }) => {
    const existingAcademy = await Academy.findOne({
      name: {
        $regex: `^${data.name.trim()}$`,
        $options: "i",
      },
      isDeleted: false,
    });

    if (existingAcademy) {
      throw new ApiError(409, "Academy with this name already exists");
    }

    let managerId = data.managerId || null;

    if (role === "MANAGER") {
      managerId = userId;
    }

    if (managerId) {
      await this.validateManager(managerId);
    }

    const slug = await this.generateSlug(data.name);

    const academy = await Academy.create({
      ...data,
      slug,
      managerId,
      createdBy: userId,
      status: "PENDING",
      approvalStatus: "PENDING",
    });

    return academy;
  };

  static getAllAcademies = async ({
    page = 1,
    limit = 10,
    sport,
    status,
    search,
    userId,
    role,
  }) => {
    const filter = {
      isDeleted: false,
    };

    if (role === "MANAGER") {
      filter.managerId = userId;
    }

    if (sport) {
      filter.sports = sport.toUpperCase();
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.name = {
        $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const skip = (page - 1) * limit;

    const [academies, total] = await Promise.all([
      Academy.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Academy.countDocuments(filter),
    ]);

    return {
      academies,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getAcademyById = async ({ identifier, userId, role }) => {
    const academy = await this.findAcademy(identifier);

    if (
      role === "MANAGER" &&
      academy.managerId?.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You are not authorized to access this academy");
    }

    return academy;
  };

  static updateAcademy = async ({ academyId, data, userId, role }) => {
    const academy = await this.findAcademy(academyId);

    if (
      role === "MANAGER" &&
      academy.managerId?.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You are not authorized to update this academy");
    }

    if (data.managerId !== undefined && data.managerId !== null) {
      await this.validateManager(data.managerId);
    }

    if (data.name && data.name !== academy.name) {
      const duplicate = await Academy.findOne({
        _id: { $ne: academy._id },
        name: {
          $regex: `^${data.name.trim()}$`,
          $options: "i",
        },
        isDeleted: false,
      });

      if (duplicate) {
        throw new ApiError(409, "Academy with this name already exists");
      }

      data.slug = await this.generateSlug(data.name);
    }

    delete data.status;
    delete data.approvalStatus;
    delete data.approvedBy;
    delete data.approvedAt;
    delete data.rejectionReason;
    delete data.createdBy;
    delete data.isDeleted;

    Object.assign(academy, data);

    await academy.save();

    return academy;
  };

  static reviewAcademy = async ({
    academyId,
    status,
    rejectionReason,
    userId,
  }) => {
    const academy = await this.findAcademy(academyId);

    if (academy.approvalStatus !== "PENDING") {
      throw new ApiError(400, "Only pending academies can be reviewed");
    }

    if (status === "APPROVED") {
      academy.status = "ACTIVE";
      academy.approvalStatus = "APPROVED";
      academy.approvedBy = userId;
      academy.approvedAt = new Date();
      academy.rejectionReason = undefined;
    }

    if (status === "REJECTED") {
      academy.status = "REJECTED";
      academy.approvalStatus = "REJECTED";
      academy.approvedBy = userId;
      academy.approvedAt = new Date();
      academy.rejectionReason = rejectionReason;
    }

    await academy.save();

    return academy;
  };

  static deleteAcademy = async ({ academyId, userId, role }) => {
    const academy = await this.findAcademy(academyId);

    if (
      role === "MANAGER" &&
      academy.managerId?.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You are not authorized to delete this academy");
    }

    academy.isDeleted = true;
    academy.status = "SUSPENDED";

    await academy.save();

    return academy;
  };
}

module.exports = AcademyService;
