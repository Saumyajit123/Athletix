const TrainingProgramService = require("../trainingProgramService");
const TrainingProgram = require("../../models/trainingProgram");
const TrainingEnrollment = require("../../models/trainingEnrollment");
const Academy = require("../../models/academy");
const User = require("../../models/user");

class TrainingProgramEjsService {
  static getPrograms = async (filters, user) => {
    const result = await TrainingProgramService.getAllPrograms({
      ...filters,
      userId: user._id,
      role: user.role,
    });

    const academyIds = [
      ...new Set(
        result.programs.map((p) => p.academyId?.toString()).filter(Boolean),
      ),
    ];

    const coachIds = [
      ...new Set(
        result.programs.flatMap((p) =>
          (p.coachIds || []).map((id) => id.toString()),
        ),
      ),
    ];

    const [academies, coaches] = await Promise.all([
      Academy.find({ _id: { $in: academyIds } })
        .select("name")
        .lean(),

      User.find({ _id: { $in: coachIds } })
        .select("name")
        .lean(),
    ]);

    const academyMap = new Map(academies.map((a) => [a._id.toString(), a]));

    const coachMap = new Map(coaches.map((c) => [c._id.toString(), c]));

    return {
      programs: result.programs.map((program) => ({
        ...program,
        academy: academyMap.get(program.academyId?.toString()) || null,
        coaches: (program.coachIds || [])
          .map((id) => coachMap.get(id.toString()))
          .filter(Boolean),
      })),
      pagination: result.pagination,
      filters,
    };
  };

  static getFormData = async (user) => {
    const academyFilter = {
      isDeleted: false,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
    };

    if (user.role === "MANAGER") {
      academyFilter.managerId = user._id;
    }

    const [academies, coaches] = await Promise.all([
      Academy.find(academyFilter)
        .select("name sports")
        .sort({ name: 1 })
        .lean(),

      User.find({
        role: "COACH",
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      })
        .select("name email sports")
        .sort({ name: 1 })
        .lean(),
    ]);

    return { academies, coaches };
  };

  static createProgram = async (data, user) => {
    return TrainingProgramService.createProgram({
      data,
      userId: user._id,
      role: user.role,
    });
  };

  static getDetails = async (identifier, user) => {
    const program = await TrainingProgramService.getProgramById({
      identifier,
      userId: user._id,
      role: user.role,
    });

    await program.populate([
      { path: "academyId", select: "name address sports" },
      { path: "coachIds", select: "name email sports" },
      { path: "createdBy", select: "name role" },
    ]);

    let enrollments = [];
    let ownEnrollment = null;

    if (["ADMIN", "MANAGER"].includes(user.role)) {
      const result = await TrainingProgramService.getProgramPlayers({
        programId: program._id,
        userId: user._id,
        role: user.role,
        page: 1,
        limit: 100,
      });

      enrollments = result.enrollments;
    }

    if (user.role === "PLAYER") {
      ownEnrollment = await TrainingEnrollment.findOne({
        programId: program._id,
        playerId: user._id,
      }).lean();
    }

    return { program, enrollments, ownEnrollment };
  };

  static reviewProgram = async (programId, data, user) => {
    return TrainingProgramService.reviewProgram({
      programId,
      status: data.status,
      rejectionReason: data.rejectionReason,
      userId: user._id,
    });
  };

  static enrollPlayer = async (programId, user) => {
    return TrainingProgramService.playerEnrollment({
      programId,
      playerId: user._id,
    });
  };

  static reviewEnrollment = async (programId, playerId, data, user) => {
    return TrainingProgramService.reviewEnrollment({
      programId,
      playerId,
      status: data.status,
      rejectionReason: data.rejectionReason,
      userId: user._id,
      role: user.role,
    });
  };

  static deleteProgram = async (programId, user) => {
    return TrainingProgramService.deleteProgram({
      programId,
      userId: user._id,
      role: user.role,
    });
  };
}

module.exports = TrainingProgramEjsService;
