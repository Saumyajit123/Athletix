const SportsEvent = require("../models/sportsEvent");
const EventRegistration = require("../models/eventRegistration");
const Academy = require("../models/academy");

class SportsEventAnalyticsService {
  static getDateFilter = (query) => {
    const filter = {};

    if (query.fromDate || query.toDate) {
      filter.startDate = {};

      if (query.fromDate) {
        filter.startDate.$gte = new Date(query.fromDate);
      }

      if (query.toDate) {
        filter.startDate.$lte = new Date(query.toDate);
      }
    }

    return filter;
  };

  static getOverview = async (query = {}, user) => {
    const filter = {
      isDeleted: false,
      ...this.getDateFilter(query),
    };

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
      filter.academyId = query.academyId;
    }

    const [eventStats, registrationStats, registrationCount] =
      await Promise.all([
        SportsEvent.aggregate([
          { $match: filter },
          {
            $group: {
              _id: null,
              totalEvents: { $sum: 1 },

              pendingEvents: {
                $sum: {
                  $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0],
                },
              },

              upcomingEvents: {
                $sum: {
                  $cond: [{ $eq: ["$status", "UPCOMING"] }, 1, 0],
                },
              },

              ongoingEvents: {
                $sum: {
                  $cond: [{ $eq: ["$status", "ONGOING"] }, 1, 0],
                },
              },

              completedEvents: {
                $sum: {
                  $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0],
                },
              },

              cancelledEvents: {
                $sum: {
                  $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0],
                },
              },

              rejectedEvents: {
                $sum: {
                  $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0],
                },
              },

              approvedEvents: {
                $sum: {
                  $cond: [{ $eq: ["$approvalStatus", "APPROVED"] }, 1, 0],
                },
              },
            },
          },
        ]),

        EventRegistration.aggregate([
          {
            $match: {
              isDeleted: false,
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
          { $unwind: "$event" },
          {
            $match: {
              "event.isDeleted": false,
              ...(filter.academyId
                ? { "event.academyId": filter.academyId }
                : {}),
              ...(query.fromDate || query.toDate
                ? {
                    "event.startDate": filter.startDate,
                  }
                : {}),
            },
          },
          {
            $group: {
              _id: null,

              totalRegistrations: { $sum: 1 },

              approvedRegistrations: {
                $sum: {
                  $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0],
                },
              },

              pendingRegistrations: {
                $sum: {
                  $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0],
                },
              },

              rejectedRegistrations: {
                $sum: {
                  $cond: [{ $eq: ["$status", "REJECTED"] }, 1, 0],
                },
              },

              waitlistedRegistrations: {
                $sum: {
                  $cond: [{ $eq: ["$status", "WAITLISTED"] }, 1, 0],
                },
              },

              cancelledRegistrations: {
                $sum: {
                  $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0],
                },
              },
            },
          },
        ]),

        SportsEvent.countDocuments(filter),
      ]);

    return {
      events: eventStats[0] || {
        totalEvents: 0,
        pendingEvents: 0,
        upcomingEvents: 0,
        ongoingEvents: 0,
        completedEvents: 0,
        cancelledEvents: 0,
        rejectedEvents: 0,
        approvedEvents: 0,
      },

      registrations: registrationStats[0] || {
        totalRegistrations: 0,
        approvedRegistrations: 0,
        pendingRegistrations: 0,
        rejectedRegistrations: 0,
        waitlistedRegistrations: 0,
        cancelledRegistrations: 0,
      },
    };
  };

  static getSportAnalytics = async (query = {}, user) => {
    const filter = {
      isDeleted: false,
      ...this.getDateFilter(query),
    };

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
      filter.academyId = query.academyId;
    }

    return SportsEvent.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$sport",
          totalEvents: { $sum: 1 },
          upcomingEvents: {
            $sum: {
              $cond: [{ $eq: ["$status", "UPCOMING"] }, 1, 0],
            },
          },
          ongoingEvents: {
            $sum: {
              $cond: [{ $eq: ["$status", "ONGOING"] }, 1, 0],
            },
          },
          completedEvents: {
            $sum: {
              $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0],
            },
          },
          totalCapacity: { $sum: "$maxParticipants" },
          totalParticipants: { $sum: "$totalParticipants" },
        },
      },
      {
        $project: {
          sport: "$_id",
          _id: 0,
          totalEvents: 1,
          upcomingEvents: 1,
          ongoingEvents: 1,
          completedEvents: 1,
          totalCapacity: 1,
          totalParticipants: 1,
          capacityUtilization: {
            $cond: [
              { $gt: ["$totalCapacity", 0] },
              {
                $multiply: [
                  {
                    $divide: ["$totalParticipants", "$totalCapacity"],
                  },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { totalEvents: -1 } },
    ]);
  };

  static getEventTypeAnalytics = async (query = {}, user) => {
    const filter = {
      isDeleted: false,
      ...this.getDateFilter(query),
    };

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
      filter.academyId = query.academyId;
    }

    return SportsEvent.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$eventType",
          totalEvents: { $sum: 1 },
          totalParticipants: { $sum: "$totalParticipants" },
          totalCapacity: { $sum: "$maxParticipants" },
          totalRevenue: {
            $sum: {
              $multiply: ["$registrationFee", "$totalParticipants"],
            },
          },
        },
      },
      {
        $project: {
          eventType: "$_id",
          _id: 0,
          totalEvents: 1,
          totalParticipants: 1,
          totalCapacity: 1,
          totalRevenue: 1,
        },
      },
      { $sort: { totalEvents: -1 } },
    ]);
  };

  static getPopularEvents = async (query = {}, user) => {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 10);

    const filter = {
      isDeleted: false,
      ...this.getDateFilter(query),
    };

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
      filter.academyId = query.academyId;
    }

    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
      SportsEvent.find(filter)
        .sort({ totalParticipants: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          "name slug sport eventType venue startDate endDate maxParticipants totalParticipants registrationFee status",
        ),

      SportsEvent.countDocuments(filter),
    ]);

    return {
      events,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getRegistrationTrends = async (query = {}, user) => {
    const eventFilter = {
      isDeleted: false,
      ...this.getDateFilter(query),
    };

    if (user.role === "MANAGER") {
      const academies = await Academy.find({
        managerId: user._id,
        isDeleted: false,
      }).select("_id");

      eventFilter.academyId = {
        $in: academies.map((academy) => academy._id),
      };
    }

    if (query.academyId) {
      eventFilter.academyId = query.academyId;
    }

    const events = await SportsEvent.find(eventFilter).select("_id");

    return EventRegistration.aggregate([
      {
        $match: {
          eventId: { $in: events.map((event) => event._id) },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$registeredAt" },
            month: { $month: "$registeredAt" },
            day: { $dayOfMonth: "$registeredAt" },
          },
          totalRegistrations: { $sum: 1 },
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
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
          "_id.day": 1,
        },
      },
    ]);
  };

  static getRevenueAnalytics = async (query = {}, user) => {
    const filter = {
      isDeleted: false,
      ...this.getDateFilter(query),
    };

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
      filter.academyId = query.academyId;
    }

    return SportsEvent.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalEvents: { $sum: 1 },
          totalParticipants: { $sum: "$totalParticipants" },
          estimatedRevenue: {
            $sum: {
              $multiply: ["$registrationFee", "$totalParticipants"],
            },
          },
          averageFee: { $avg: "$registrationFee" },
        },
      },
      {
        $project: {
          _id: 0,
          totalEvents: 1,
          totalParticipants: 1,
          estimatedRevenue: 1,
          averageFee: 1,
        },
      },
    ]);
  };

  static getSingleEventAnalytics = async (eventId, user) => {
    const event = await SportsEvent.findOne({
      _id: eventId,
      isDeleted: false,
    });

    if (!event) {
      throw new Error("Sports event not found");
    }

    if (
      user.role === "MANAGER" &&
      event.organizerId.toString() !== user._id.toString()
    ) {
      throw new Error("You are not authorized to view this event");
    }

    const registrationStats = await EventRegistration.aggregate([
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

    const stats = registrationStats[0] || {
      total: 0,
      approved: 0,
      pending: 0,
      rejected: 0,
      waitlisted: 0,
      cancelled: 0,
    };

    return {
      event,
      registrations: stats,
      capacity: {
        maximum: event.maxParticipants,
        occupied: stats.approved,
        remaining: Math.max(event.maxParticipants - stats.approved, 0),
        utilization: event.maxParticipants
          ? Number(((stats.approved / event.maxParticipants) * 100).toFixed(2))
          : 0,
      },
      revenue: {
        registrationFee: event.registrationFee,
        estimatedRevenue: event.registrationFee * stats.approved,
      },
    };
  };

  static getAcademyAnalytics = async (academyId, query, user) => {
    const academy = await Academy.findOne({
      _id: academyId,
      isDeleted: false,
    });

    if (!academy) {
      throw new Error("Academy not found");
    }

    if (
      user.role === "MANAGER" &&
      academy.managerId.toString() !== user._id.toString()
    ) {
      throw new Error("You are not authorized to view this academy");
    }

    const filter = {
      academyId: academy._id,
      isDeleted: false,
      ...this.getDateFilter(query),
    };

    const [
      totalEvents,
      completedEvents,
      upcomingEvents,
      registrations,
      revenue,
    ] = await Promise.all([
      SportsEvent.countDocuments(filter),

      SportsEvent.countDocuments({
        ...filter,
        status: "COMPLETED",
      }),

      SportsEvent.countDocuments({
        ...filter,
        status: "UPCOMING",
      }),

      EventRegistration.countDocuments({
        academyId: academy._id,
        isDeleted: false,
      }),

      SportsEvent.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            revenue: {
              $sum: {
                $multiply: ["$registrationFee", "$totalParticipants"],
              },
            },
          },
        },
      ]),
    ]);

    return {
      academy: {
        _id: academy._id,
        name: academy.name,
        slug: academy.slug,
      },
      analytics: {
        totalEvents,
        completedEvents,
        upcomingEvents,
        totalRegistrations: registrations,
        estimatedRevenue: revenue[0]?.revenue || 0,
      },
    };
  };
}

module.exports = SportsEventAnalyticsService;
