const mongoose = require("mongoose");

const EventCertificate = require("../../models/eventCertificate");
const SportsEvent = require("../../models/sportsEvent");
const EventRegistration = require("../../models/eventRegistration");
const User = require("../../models/user");
const Academy = require("../../models/academy");
const EventCertificateService = require("../eventCertificateService");
const ApiError = require("../../utils/apiError");

class EventCertificateEjsService {
  static getAcademies = async (user) => {
    const match = {
      isDeleted: false,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
    };

    if (user.role === "MANAGER") {
      match.managerId = user._id;
    }

    return Academy.aggregate([
      { $match: match },
      { $project: { name: 1 } },
      { $sort: { name: 1 } },
    ]);
  };

  static getCertificates = async (query, user) => {
    const match = {};

    if (user.role === "MANAGER") {
      const academies = await Academy.find({
        managerId: user._id,
        isDeleted: false,
      })
        .select("_id")
        .lean();

      match.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    if (query.academyId) {
      if (user.role === "MANAGER") {
        const allowed = await Academy.exists({
          _id: query.academyId,
          managerId: user._id,
          isDeleted: false,
        });

        if (!allowed) {
          throw new ApiError(
            403,
            "You are not authorized to access this academy",
          );
        }
      }

      match.academyId = new mongoose.Types.ObjectId(query.academyId);
    }

    if (query.eventId)
      match.eventId = new mongoose.Types.ObjectId(query.eventId);
    if (query.playerId)
      match.playerId = new mongoose.Types.ObjectId(query.playerId);
    if (query.certificateType) match.certificateType = query.certificateType;
    if (query.status) match.status = query.status;

    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);

    const result = await EventCertificate.aggregate([
      { $match: match },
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
        $lookup: {
          from: "users",
          localField: "playerId",
          foreignField: "_id",
          as: "player",
        },
      },
      {
        $unwind: {
          path: "$player",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "academies",
          localField: "academyId",
          foreignField: "_id",
          as: "academy",
        },
      },
      {
        $unwind: {
          path: "$academy",
          preserveNullAndEmptyArrays: true,
        },
      },
      { $sort: { issueDate: -1 } },
      {
        $facet: {
          certificates: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          metadata: [{ $count: "total" }],
        },
      },
    ]);

    const certificates = result[0]?.certificates || [];
    const total = result[0]?.metadata?.[0]?.total || 0;

    return {
      certificates,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      filters: query,
    };
  };

  static getCreateFormData = async (user, eventId) => {
    const eventMatch = {
      isDeleted: false,
      status: "COMPLETED",
      approvalStatus: "APPROVED",
    };

    const events = await SportsEvent.aggregate([
      { $match: eventMatch },
      {
        $lookup: {
          from: "academies",
          localField: "academyId",
          foreignField: "_id",
          as: "academy",
        },
      },
      { $unwind: "$academy" },
      ...(user.role === "MANAGER"
        ? [{ $match: { "academy.managerId": user._id } }]
        : []),
      {
        $project: {
          name: 1,
          sport: 1,
          startDate: 1,
          academyId: 1,
          "academy.name": 1,
        },
      },
      { $sort: { startDate: -1 } },
    ]);

    let selectedEvent = null;
    let eligiblePlayers = [];

    if (eventId) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        throw new ApiError(400, "Invalid event ID");
      }

      selectedEvent = events.find(
        (event) => event._id.toString() === eventId.toString(),
      );

      if (!selectedEvent) {
        throw new ApiError(404, "Completed event not found or access denied");
      }

      const registrations = await EventRegistration.aggregate([
        {
          $match: {
            eventId: selectedEvent._id,
            status: "APPROVED",
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "playerId",
            foreignField: "_id",
            as: "player",
          },
        },
        { $unwind: "$player" },
        {
          $project: {
            _id: "$player._id",
            name: "$player.name",
            email: "$player.email",
          },
        },
        { $sort: { name: 1 } },
      ]);

      eligiblePlayers = registrations;
    }

    return { events, selectedEvent, eligiblePlayers };
  };

  static createCertificate = async (data, user) => {
    return EventCertificateService.createCertificate({ data, user });
  };

  static getCertificateDetails = async (certificateId, user) => {
    const certificate = await EventCertificateService.getCertificateById({
      certificateId,
      user,
    });

    const [details] = await EventCertificate.aggregate([
      { $match: { _id: certificate._id } },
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
        $lookup: {
          from: "users",
          localField: "playerId",
          foreignField: "_id",
          as: "player",
        },
      },
      {
        $unwind: {
          path: "$player",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "academies",
          localField: "academyId",
          foreignField: "_id",
          as: "academy",
        },
      },
      {
        $unwind: {
          path: "$academy",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "issuedBy",
          foreignField: "_id",
          as: "issuer",
        },
      },
      {
        $unwind: {
          path: "$issuer",
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    return details;
  };

  static revokeCertificate = async (certificateId, reason, user) => {
    return EventCertificateService.revokeCertificate({
      certificateId,
      reason,
      user,
    });
  };

  static getPlayerCertificates = async (playerId, query, user) => {
    const result = await EventCertificateService.getPlayerCertificates({
      playerId,
      query,
      user,
    });

    return result;
  };

  static verifyCertificate = async (certificateId) => {
    return EventCertificateService.verifyCertificate({ certificateId });
  };
}

module.exports = EventCertificateEjsService;
