const mongoose = require("mongoose");

const SportsEvent = require("../../models/sportsEvent");
const EventRegistration = require("../../models/eventRegistration");
const Academy = require("../../models/academy");
const SportsEventService = require("../sportsEventService");
const ApiError = require("../../utils/apiError");

class SportsEventEjsService {
  static getAcademies = async (user) => {
    const filter = {
      isDeleted: false,
      status: "ACTIVE",
      approvalStatus: "APPROVED",
    };

    if (user.role === "MANAGER") {
      filter.managerId = user._id;
    }

    return Academy.find(filter).select("name sports").sort({ name: 1 }).lean();
  };

  static getEvents = async (query, user) => {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const match = { isDeleted: false };

    if (query.sport) match.sport = query.sport;
    if (query.eventType) match.eventType = query.eventType;
    if (query.status) match.status = query.status;
    if (query.city) {
      match["venue.city"] = {
        $regex: String(query.city).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (query.search) {
      match.name = {
        $regex: String(query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (query.academyId && mongoose.Types.ObjectId.isValid(query.academyId)) {
      match.academyId = new mongoose.Types.ObjectId(query.academyId);
    }

    if (query.fromDate || query.toDate) {
      match.startDate = {};
      if (query.fromDate) match.startDate.$gte = new Date(query.fromDate);
      if (query.toDate) match.startDate.$lte = new Date(query.toDate);
    }

    if (["PLAYER", "COACH"].includes(user.role)) {
      match.status = "UPCOMING";
      match.approvalStatus = "APPROVED";
    }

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

    const pipeline = [
      { $match: match },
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
          localField: "organizerId",
          foreignField: "_id",
          as: "organizer",
        },
      },
      {
        $unwind: {
          path: "$organizer",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $sort: { startDate: 1, createdAt: -1 },
      },
      {
        $facet: {
          events: [{ $skip: skip }, { $limit: limit }],
          count: [{ $count: "total" }],
        },
      },
    ];

    const [result] = await SportsEvent.aggregate(pipeline);
    const events = result?.events || [];
    const total = result?.count?.[0]?.total || 0;

    let registrations = [];

    if (user.role === "PLAYER" && events.length) {
      registrations = await EventRegistration.find({
        playerId: user._id,
        eventId: { $in: events.map((event) => event._id) },
        isDeleted: false,
      })
        .select("eventId status")
        .lean();
    }

    const registrationMap = new Map(
      registrations.map((item) => [item.eventId.toString(), item]),
    );

    const mappedEvents = events.map((event) => ({
      ...event,
      myRegistration: registrationMap.get(event._id.toString()) || null,
    }));

    return {
      events: mappedEvents,
      filters: query,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getEventDetails = async (identifier, user) => {
    let match = { isDeleted: false };

    if (mongoose.Types.ObjectId.isValid(identifier)) {
      match._id = new mongoose.Types.ObjectId(identifier);
    } else {
      match.slug = identifier;
    }

    const [event] = await SportsEvent.aggregate([
      { $match: match },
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
          localField: "organizerId",
          foreignField: "_id",
          as: "organizer",
        },
      },
      {
        $unwind: {
          path: "$organizer",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "approvedBy",
          foreignField: "_id",
          as: "approver",
        },
      },
      {
        $unwind: {
          path: "$approver",
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    if (!event) {
      throw new ApiError(404, "Sports event not found");
    }

    if (
      ["PLAYER", "COACH"].includes(user.role) &&
      (event.status !== "UPCOMING" || event.approvalStatus !== "APPROVED")
    ) {
      throw new ApiError(403, "This event is not available");
    }

    if (user.role === "MANAGER") {
      const academy = await Academy.findOne({
        _id: event.academyId,
        managerId: user._id,
        isDeleted: false,
      }).lean();

      if (!academy) {
        throw new ApiError(403, "You are not authorized to view this event");
      }
    }

    let myRegistration = null;

    if (user.role === "PLAYER") {
      myRegistration = await EventRegistration.findOne({
        eventId: event._id,
        playerId: user._id,
        isDeleted: false,
      }).lean();
    }

    return { event, myRegistration };
  };

  static getParticipants = async (eventId, query) => {
    return SportsEventService.getParticipants(eventId, query, {
      _id: query.userId,
      role: query.userRole,
    });
  };

  static getParticipantsForPage = async (eventId, query, user) => {
    return SportsEventService.getParticipants(eventId, query, user);
  };

  static getPlayerRegistrations = async (user, query) => {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const match = {
      playerId: user._id,
      isDeleted: false,
    };

    if (query.status) match.status = query.status;

    const [result] = await EventRegistration.aggregate([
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
          preserveNullAndEmptyArrays: false,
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
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          registrations: [{ $skip: skip }, { $limit: limit }],
          count: [{ $count: "total" }],
        },
      },
    ]);

    const registrations = result?.registrations || [];
    const total = result?.count?.[0]?.total || 0;

    return {
      registrations,
      filters: query,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static createEvent = async (body, user) => {
    return SportsEventService.createEvent(body, user);
  };

  static updateEvent = async (eventId, body, user) => {
    return SportsEventService.updateEvent(eventId, body, user);
  };

  static reviewEvent = async (eventId, body, user) => {
    return SportsEventService.reviewEvent(eventId, body, user);
  };

  static deleteEvent = async (eventId, user) => {
    return SportsEventService.deleteEvent(eventId, user);
  };

  static registerPlayer = async (eventId, body, user) => {
    return SportsEventService.registerPlayer(eventId, body, user);
  };

  static cancelRegistration = async (eventId, user) => {
    return SportsEventService.cancelRegistration(eventId, user);
  };

  static reviewRegistration = async (eventId, playerId, body, user) => {
    return SportsEventService.reviewRegistration(eventId, playerId, body, user);
  };
}

module.exports = SportsEventEjsService;
