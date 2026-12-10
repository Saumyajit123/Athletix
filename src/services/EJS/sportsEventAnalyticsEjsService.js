const mongoose = require("mongoose");

const SportsEvent = require("../../models/sportsEvent");
const EventRegistration = require("../../models/eventRegistration");
const Academy = require("../../models/academy");
const SportsEventAnalyticsService = require("../sportsEventAnalyticsService");
const ApiError = require("../../utils/apiError");

class SportsEventAnalyticsEjsService {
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
      { $project: { name: 1, slug: 1 } },
      { $sort: { name: 1 } },
    ]);
  };

  static getDashboard = async (query, user) => {
    const [overview, sports, eventTypes, popular, trends, revenue, academies] =
      await Promise.all([
        SportsEventAnalyticsService.getOverview(query, user),
        SportsEventAnalyticsService.getSportAnalytics(query, user),
        SportsEventAnalyticsService.getEventTypeAnalytics(query, user),
        SportsEventAnalyticsService.getPopularEvents(query, user),
        SportsEventAnalyticsService.getRegistrationTrends(query, user),
        SportsEventAnalyticsService.getRevenueAnalytics(query, user),
        this.getAcademies(user),
      ]);

    return {
      overview,
      sports,
      eventTypes,
      popularEvents: popular.events || [],
      pagination: popular.pagination,
      trends,
      revenue: revenue[0] || {
        totalEvents: 0,
        totalParticipants: 0,
        estimatedRevenue: 0,
        averageFee: 0,
      },
      academies,
      filters: query,
    };
  };

  static getEventAnalytics = async (eventId, user) => {
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      throw new ApiError(400, "Invalid event ID");
    }

    const [event] = await SportsEvent.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(eventId),
          isDeleted: false,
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
    ]);

    if (!event) {
      throw new ApiError(404, "Sports event not found");
    }

    if (
      user.role === "MANAGER" &&
      (!event.academy ||
        event.academy.managerId.toString() !== user._id.toString())
    ) {
      throw new ApiError(403, "You are not authorized to view this event");
    }

    const [registrationStats] = await EventRegistration.aggregate([
      {
        $match: {
          eventId: event._id,
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          approved: {
            $sum: {
              $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0],
            },
          },
          pending: {
            $sum: {
              $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0],
            },
          },
          rejected: {
            $sum: {
              $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0],
            },
          },
          waitlisted: {
            $sum: {
              $cond: [{ $eq: ["$status", "WAITLISTED"] }, 1, 0],
            },
          },
          cancelled: {
            $sum: {
              $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0],
            },
          },
        },
      },
    ]);

    const registrations = registrationStats || {
      total: 0,
      approved: 0,
      pending: 0,
      rejected: 0,
      waitlisted: 0,
      cancelled: 0,
    };

    const maximum = Number(event.maxParticipants) || 0;
    const approved = registrations.approved || 0;

    return {
      event,
      registrations,
      capacity: {
        maximum,
        occupied: approved,
        remaining: Math.max(maximum - approved, 0),
        utilization: maximum
          ? Number(((approved / maximum) * 100).toFixed(2))
          : 0,
      },
      revenue: {
        registrationFee: Number(event.registrationFee) || 0,
        estimatedRevenue: (Number(event.registrationFee) || 0) * approved,
      },
    };
  };

  static getAcademyAnalytics = async (academyId, query, user) => {
    return SportsEventAnalyticsService.getAcademyAnalytics(
      academyId,
      query,
      user,
    );
  };
}

module.exports = SportsEventAnalyticsEjsService;
