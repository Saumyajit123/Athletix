const mongoose = require("mongoose");
const crypto = require("crypto");

const EventCertificate = require("../models/eventCertificate");
const SportsEvent = require("../models/sportsEvent");
const EventRegistration = require("../models/eventRegistration");
const User = require("../models/user");
const Academy = require("../models/academy");
const ApiError = require("../utils/apiError");

class EventCertificateService {
  static generateCertificateId = () => {
    return `SPORTSYNC-${crypto
      .randomUUID()
      .replace(/-/g, "")
      .substring(0, 12)
      .toUpperCase()}`;
  };

  static validateAcademyAccess = async ({ academyId, userId, role }) => {
    const academy = await Academy.findOne({
      _id: academyId,
      isDeleted: false,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
    });

    if (!academy) {
      throw new ApiError(404, "Approved active academy not found");
    }

    if (
      role === "MANAGER" &&
      academy.managerId?.toString() !== userId.toString()
    ) {
      throw new ApiError(403, "You are not authorized to manage this academy");
    }

    return academy;
  };

  static createCertificate = async ({ data, user }) => {
    const { eventId, playerId, certificateType, title, description } = data;

    if (
      !mongoose.Types.ObjectId.isValid(eventId) ||
      !mongoose.Types.ObjectId.isValid(playerId)
    ) {
      throw new ApiError(400, "Invalid event or player ID");
    }

    const event = await SportsEvent.findOne({
      _id: eventId,
      isDeleted: false,
      status: "COMPLETED",
      approvalStatus: "APPROVED",
    });

    if (!event) {
      throw new ApiError(404, "Completed and approved event not found");
    }

    await this.validateAcademyAccess({
      academyId: event.academyId,
      userId: user._id,
      role: user.role,
    });

    const player = await User.findOne({
      _id: playerId,
      role: "PLAYER",
      accountStatus: "ACTIVE",
    });

    if (!player) {
      throw new ApiError(404, "Active player not found");
    }

    const registration = await EventRegistration.findOne({
      eventId,
      playerId,
      status: "APPROVED",
      isDeleted: false,
    });

    if (!registration) {
      throw new ApiError(
        400,
        "Player does not have an approved registration for this event",
      );
    }

    const existingCertificate = await EventCertificate.findOne({
      eventId,
      playerId,
      certificateType,
    });

    if (existingCertificate) {
      throw new ApiError(
        409,
        "This certificate has already been issued to this player",
      );
    }

    const certificate = await EventCertificate.create({
      certificateId: this.generateCertificateId(),
      eventId,
      playerId,
      academyId: event.academyId,
      sport: event.sport,
      certificateType,
      title,
      description,
      recipientName: player.name,
      issuedBy: user._id,
    });

    return certificate;
  };

  static getAllCertificates = async ({ query, user }) => {
    const filter = {};

    if (user.role === "MANAGER") {
      const academies = await Academy.find({
        managerId: user._id,
        isDeleted: false,
      }).select("_id");

      filter.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    if (query.academyId) {
      if (user.role === "MANAGER") {
        const academy = await Academy.findOne({
          _id: query.academyId,
          managerId: user._id,
          isDeleted: false,
        });

        if (!academy) {
          throw new ApiError(
            403,
            "You are not authorized to access this academy",
          );
        }
      }

      filter.academyId = query.academyId;
    }

    if (query.eventId) filter.eventId = query.eventId;
    if (query.playerId) filter.playerId = query.playerId;
    if (query.certificateType) {
      filter.certificateType = query.certificateType;
    }
    if (query.status) filter.status = query.status;

    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const [certificates, total] = await Promise.all([
      EventCertificate.find(filter)
        .sort({ issueDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      EventCertificate.countDocuments(filter),
    ]);

    return {
      certificates,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getCertificateById = async ({ certificateId, user }) => {
    const certificate = await EventCertificate.findOne({
      certificateId: certificateId.toUpperCase(),
    }).lean();

    if (!certificate) {
      throw new ApiError(404, "Certificate not found");
    }

    if (user.role === "MANAGER") {
      await this.validateAcademyAccess({
        academyId: certificate.academyId,
        userId: user._id,
        role: user.role,
      });
    }

    if (user.role === "PLAYER") {
      if (certificate.playerId.toString() !== user._id.toString()) {
        throw new ApiError(
          403,
          "You are not authorized to view this certificate",
        );
      }
    }

    return certificate;
  };

  static getPlayerCertificates = async ({ playerId, query, user }) => {
    if (!mongoose.Types.ObjectId.isValid(playerId)) {
      throw new ApiError(400, "Invalid player ID");
    }

    if (user.role === "PLAYER" && user._id.toString() !== playerId.toString()) {
      throw new ApiError(403, "You can only view your own certificates");
    }

    const filter = { playerId };

    if (user.role === "MANAGER") {
      const academies = await Academy.find({
        managerId: user._id,
        isDeleted: false,
      }).select("_id");

      const academyIds = academies.map((academy) => academy._id);

      filter.academyId = { $in: academyIds };
    }

    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;

    const [certificates, total] = await Promise.all([
      EventCertificate.find(filter)
        .sort({ issueDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      EventCertificate.countDocuments(filter),
    ]);

    return {
      certificates,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static revokeCertificate = async ({ certificateId, reason, user }) => {
    const certificate = await EventCertificate.findOne({
      certificateId: certificateId.toUpperCase(),
    });

    if (!certificate) {
      throw new ApiError(404, "Certificate not found");
    }

    if (certificate.status === "REVOKED") {
      throw new ApiError(400, "Certificate is already revoked");
    }

    if (user.role === "MANAGER") {
      await this.validateAcademyAccess({
        academyId: certificate.academyId,
        userId: user._id,
        role: user.role,
      });
    }

    certificate.status = "REVOKED";
    certificate.revokedBy = user._id;
    certificate.revokedAt = new Date();
    certificate.revocationReason = reason;

    await certificate.save();

    return certificate;
  };

  static verifyCertificate = async ({ certificateId }) => {
    const result = await EventCertificate.aggregate([
      {
        $match: {
          certificateId: certificateId.toUpperCase(),
        },
      },
      {
        $lookup: {
          from: "sportsevents",
          localField: "eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      {
        $unwind: {
          path: "$event",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          certificateId: 1,
          recipientName: 1,
          title: 1,
          certificateType: 1,
          sport: 1,
          issueDate: 1,
          status: 1,
          revocationReason: 1,
          valid: {
            $eq: ["$status", "ISSUED"],
          },
          event: {
            name: "$event.name",
            sport: "$event.sport",
            startDate: "$event.startDate",
            endDate: "$event.endDate",
            venue: "$event.venue",
          },
        },
      },
    ]);

    if (!result.length) {
      throw new ApiError(404, "Certificate not found");
    }

    return result[0];
  };
}

module.exports = EventCertificateService;
