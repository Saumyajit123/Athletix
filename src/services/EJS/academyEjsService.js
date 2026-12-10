const Academy = require("../../models/academy");
const User = require("../../models/user");
const AcademyService = require("../academyService");

class AcademyEjsService {
  static getAcademies = async (filters, user) => {
    const page = Number(filters.page || 1);
    const limit = Number(filters.limit || 10);

    const query = { isDeleted: false };

    if (user.role === "MANAGER") {
      query.managerId = user._id;
    }

    if (["COACH", "PLAYER"].includes(user.role)) {
      query.status = "ACTIVE";
      query.approvalStatus = "APPROVED";
    } else {
      if (filters.status) query.status = filters.status;
    }

    if (filters.sport) {
      query.sports = filters.sport;
    }

    if (filters.search) {
      query.name = {
        $regex: filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const skip = (page - 1) * limit;

    const [academies, total] = await Promise.all([
      Academy.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Academy.countDocuments(query),
    ]);

    const managerIds = academies
      .map((academy) => academy.managerId)
      .filter(Boolean);

    const managers = await User.find({
      _id: { $in: managerIds },
    })
      .select("name email")
      .lean();

    const managerMap = new Map(
      managers.map((manager) => [manager._id.toString(), manager]),
    );

    const academyList = academies.map((academy) => ({
      ...academy,
      manager: academy.managerId
        ? managerMap.get(academy.managerId.toString()) || null
        : null,
    }));

    const totalPages = Math.ceil(total / limit);

    return {
      academies: academyList,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
      filters,
    };
  };

  static getAcademyDetails = async (academyId, user) => {
    const academy = await AcademyService.getAcademyById({
      identifier: academyId,
      userId: user._id,
      role: user.role,
    });

    const manager = academy.managerId
      ? await User.findById(academy.managerId)
          .select("name email phone profileImage")
          .lean()
      : null;

    const coachIds = academy.coaches || [];
    const playerIds = academy.players || [];

    const [coaches, players] = await Promise.all([
      User.find({ _id: { $in: coachIds } })
        .select("name email sports profileImage")
        .lean(),

      User.find({ _id: { $in: playerIds } })
        .select("name email sports profileImage")
        .lean(),
    ]);

    return {
      academy: academy.toObject ? academy.toObject() : academy,
      manager,
      coaches,
      players,
    };
  };

  static getFormData = async () => {
    const managers = await User.find({
      role: "MANAGER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: { $ne: true },
    })
      .select("name email")
      .sort({ name: 1 })
      .lean();

    return { managers };
  };

  static createAcademy = async (data, user) => {
    return AcademyService.createAcademy({
      data,
      userId: user._id,
      role: user.role,
    });
  };

  static updateAcademy = async (academyId, data, user) => {
    return AcademyService.updateAcademy({
      academyId,
      data,
      userId: user._id,
      role: user.role,
    });
  };

  static reviewAcademy = async (academyId, data, user) => {
    return AcademyService.reviewAcademy({
      academyId,
      status: data.status,
      rejectionReason: data.rejectionReason,
      userId: user._id,
    });
  };

  static deleteAcademy = async (academyId, user) => {
    return AcademyService.deleteAcademy({
      academyId,
      userId: user._id,
      role: user.role,
    });
  };
}

module.exports = AcademyEjsService;
