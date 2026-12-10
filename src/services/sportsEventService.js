const mongoose = require("mongoose");
const slugify = require("slugify");

const SportsEvent = require("../models/sportsEvent");
const EventRegistration = require("../models/eventRegistration");
const Academy = require("../models/academy");
const User = require("../models/user");
const ApiError = require("../utils/apiError");

class SportsEventService {
  static generateSlug = async (name) => {
    const baseSlug = slugify(name, {
      lower: true,
      strict: true,
    });

    let slug = baseSlug;
    let count = 1;

    while (await SportsEvent.findOne({ slug })) {
      slug = `${baseSlug}-${count++}`;
    }

    return slug;
  };

  static findEvent = async (identifier) => {
    let event;

    if (mongoose.Types.ObjectId.isValid(identifier)) {
      event = await SportsEvent.findOne({
        _id: identifier,
        isDeleted: false,
      });
    }

    if (!event) {
      event = await SportsEvent.findOne({
        slug: identifier,
        isDeleted: false,
      });
    }

    if (!event) {
      throw new ApiError(404, "Sports event not found");
    }

    return event;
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

  static createEvent = async (data, user) => {
    const academy = await this.validateAcademyAccess({
      academyId: data.academyId,
      userId: user._id,
      role: user.role,
    });

    if (!academy.sports.includes(data.sport)) {
      throw new ApiError(
        400,
        "This academy does not support the selected sport",
      );
    }

    const slug = await this.generateSlug(data.name);

    const event = await SportsEvent.create({
      ...data,
      slug,
      academyId: academy._id,
      organizerId: user._id,
      status: "PENDING",
      approvalStatus: "PENDING",
    });

    return event;
  };

  static getAllEvents = async (query, user) => {
    const {
      page = 1,
      limit = 10,
      sport,
      eventType,
      status,
      city,
      academyId,
      search,
      fromDate,
      toDate,
    } = query;

    const filter = {
      isDeleted: false,
    };

    if (sport) filter.sport = sport;
    if (eventType) filter.eventType = eventType;
    if (status) filter.status = status;
    if (city) filter["venue.city"] = new RegExp(city, "i");
    if (academyId) filter.academyId = academyId;

    if (search) {
      filter.name = new RegExp(search, "i");
    }

    if (fromDate || toDate) {
      filter.startDate = {};

      if (fromDate) {
        filter.startDate.$gte = new Date(fromDate);
      }

      if (toDate) {
        filter.startDate.$lte = new Date(toDate);
      }
    }

    if (user.role === "PLAYER" || user.role === "COACH") {
      filter.status = "UPCOMING";
      filter.approvalStatus = "APPROVED";
    }

    if (user.role === "MANAGER") {
      const academies = await Academy.find({
        managerId: user._id,
        isDeleted: false,
      }).select("_id");

      filter.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
      SportsEvent.find(filter).sort({ startDate: 1 }).skip(skip).limit(limit),

      SportsEvent.countDocuments(filter),
    ]);

    return {
      events,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getEventById = async (identifier, user) => {
    const event = await this.findEvent(identifier);

    if (
      ["PLAYER", "COACH"].includes(user.role) &&
      (event.status !== "UPCOMING" || event.approvalStatus !== "APPROVED")
    ) {
      throw new ApiError(403, "This event is not available");
    }

    if (user.role === "MANAGER") {
      await this.validateAcademyAccess({
        academyId: event.academyId,
        userId: user._id,
        role: user.role,
      });
    }

    return event;
  };

  static updateEvent = async (identifier, data, user) => {
    const event = await this.findEvent(identifier);

    await this.validateAcademyAccess({
      academyId: event.academyId,
      userId: user._id,
      role: user.role,
    });

    if (
      event.status === "ONGOING" ||
      event.status === "COMPLETED" ||
      event.status === "CANCELLED"
    ) {
      throw new ApiError(400, "This event can no longer be updated");
    }

    if (data.sport && data.sport !== event.sport) {
      const academy = await Academy.findById(event.academyId);

      if (!academy.sports.includes(data.sport)) {
        throw new ApiError(400, "Academy does not support this sport");
      }
    }

    if (data.name && data.name !== event.name) {
      data.slug = await this.generateSlug(data.name);
    }

    Object.assign(event, data);

    event.status = "PENDING";
    event.approvalStatus = "PENDING";
    event.approvedBy = undefined;
    event.approvedAt = undefined;

    await event.save();

    return event;
  };

  static reviewEvent = async (eventId, data, user) => {
    const event = await this.findEvent(eventId);

    if (event.approvalStatus !== "PENDING") {
      throw new ApiError(400, "This event has already been reviewed");
    }

    if (data.status === "APPROVED") {
      event.approvalStatus = "APPROVED";
      event.status = "UPCOMING";
      event.approvedBy = user._id;
      event.approvedAt = new Date();
      event.rejectionReason = undefined;
    } else {
      event.approvalStatus = "REJECTED";
      event.status = "REJECTED";
      event.rejectionReason = data.rejectionReason;
      event.approvedBy = undefined;
      event.approvedAt = undefined;
    }

    await event.save();

    return event;
  };

  static deleteEvent = async (eventId, user) => {
    const event = await this.findEvent(eventId);

    await this.validateAcademyAccess({
      academyId: event.academyId,
      userId: user._id,
      role: user.role,
    });

    if (event.status === "ONGOING") {
      throw new ApiError(400, "An ongoing event cannot be deleted");
    }

    event.isDeleted = true;
    event.status = "CANCELLED";

    await event.save();

    return event;
  };

  static registerPlayer = async (eventId, data, user) => {
    const event = await this.findEvent(eventId);

    if (event.status !== "UPCOMING" || event.approvalStatus !== "APPROVED") {
      throw new ApiError(400, "Registration is not available for this event");
    }

    if (new Date() > event.registrationDeadline) {
      throw new ApiError(400, "Registration deadline has passed");
    }

    const player = await User.findOne({
      _id: user._id,
      role: "PLAYER",
      accountStatus: "ACTIVE",
      approvalStatus: "APPROVED",
      isDeleted: false,
    });

    if (!player) {
      throw new ApiError(403, "Only approved active players can register");
    }

    if (
      player.sports &&
      player.sports.length &&
      !player.sports.includes(event.sport)
    ) {
      throw new ApiError(400, "You are not registered for this sport");
    }

    const existingRegistration = await EventRegistration.findOne({
      eventId: event._id,
      playerId: player._id,
    });

    if (existingRegistration) {
      throw new ApiError(409, "You have already registered for this event");
    }

    const approvedCount = await EventRegistration.countDocuments({
      eventId: event._id,
      status: "APPROVED",
      isDeleted: false,
    });

    const pendingCount = await EventRegistration.countDocuments({
      eventId: event._id,
      status: "PENDING",
      isDeleted: false,
    });

    let registrationStatus = "PENDING";

    if (approvedCount + pendingCount >= event.maxParticipants) {
      registrationStatus = "WAITLISTED";
    }

    const registration = await EventRegistration.create({
      eventId: event._id,
      playerId: player._id,
      academyId: event.academyId,
      sport: event.sport,
      status: registrationStatus,
      notes: data.notes,
    });

    return registration;
  };

  static reviewRegistration = async (eventId, playerId, data, user) => {
    const event = await this.findEvent(eventId);

    await this.validateAcademyAccess({
      academyId: event.academyId,
      userId: user._id,
      role: user.role,
    });

    const registration = await EventRegistration.findOne({
      eventId: event._id,
      playerId,
      isDeleted: false,
    });

    if (!registration) {
      throw new ApiError(404, "Event registration not found");
    }

    if (registration.status !== "PENDING") {
      throw new ApiError(400, "Only pending registrations can be reviewed");
    }

    if (data.status === "APPROVED") {
      const approvedCount = await EventRegistration.countDocuments({
        eventId: event._id,
        status: "APPROVED",
        isDeleted: false,
      });

      if (approvedCount >= event.maxParticipants) {
        throw new ApiError(400, "Event participant capacity is full");
      }

      registration.status = "APPROVED";
      registration.rejectionReason = undefined;
    } else {
      registration.status = "REJECTED";
      registration.rejectionReason = data.rejectionReason;
    }

    registration.reviewedBy = user._id;
    registration.reviewedAt = new Date();

    await registration.save();

    event.totalParticipants = await EventRegistration.countDocuments({
      eventId: event._id,
      status: "APPROVED",
      isDeleted: false,
    });

    await event.save();

    return registration;
  };

  static getParticipants = async (eventId, query, user) => {
    const event = await this.findEvent(eventId);

    await this.validateAcademyAccess({
      academyId: event.academyId,
      userId: user._id,
      role: user.role,
    });

    const { page = 1, limit = 10, status } = query;

    const filter = {
      eventId: event._id,
      isDeleted: false,
    };

    if (status) {
      filter.status = status;
    }

    const skip = (page - 1) * limit;

    const [participants, total] = await Promise.all([
      EventRegistration.aggregate([
        { $match: filter },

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
          $project: {
            playerId: 1,
            eventId: 1,
            sport: 1,
            status: 1,
            registeredAt: 1,
            notes: 1,
            "player.name": 1,
            "player.email": 1,
            "player.phone": 1,
            "player.profileImage": 1,
          },
        },

        { $skip: skip },
        { $limit: Number(limit) },
      ]),

      EventRegistration.countDocuments(filter),
    ]);

    return {
      participants,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static cancelRegistration = async (eventId, user) => {
    const event = await this.findEvent(eventId);

    const registration = await EventRegistration.findOne({
      eventId: event._id,
      playerId: user._id,
      isDeleted: false,
    });

    if (!registration) {
      throw new ApiError(404, "Your event registration was not found");
    }

    if (["REJECTED", "CANCELLED"].includes(registration.status)) {
      throw new ApiError(400, "Registration cannot be cancelled");
    }

    const wasApproved = registration.status === "APPROVED";

    registration.status = "CANCELLED";

    await registration.save();

    if (wasApproved && event.totalParticipants > 0) {
      event.totalParticipants -= 1;
      await event.save();
    }

    return registration;
  };
}

module.exports = SportsEventService;
