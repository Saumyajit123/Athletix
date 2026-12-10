const mongoose = require("mongoose");

const Tournament = require("../models/tournament");
const Match = require("../models/match");
const Team = require("../models/team");
const TournamentRegistration = require("../models/tournamentRegistration");
const ApiError = require("../utils/apiError");

class TournamentAnalyticsService {
  static findTournament = async (identifier) => {
    let tournament;

    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      tournament = await Tournament.findById(identifier);
    } else {
      tournament = await Tournament.findOne({
        slug: identifier.toLowerCase(),
      });
    }

    if (!tournament) {
      throw new ApiError(404, "Tournament not found");
    }

    return tournament;
  };

  static getTournamentAnalytics = async (identifier) => {
    const tournament = await this.findTournament(identifier);

    const tournamentId = tournament._id;
    const now = new Date();

    const [
      totalMatches,
      completedMatches,
      scheduledMatches,
      liveMatches,
      cancelledMatches,
      postponedMatches,
      upcomingMatches,
      totalRegistrations,
      approvedRegistrations,
      pendingRegistrations,
      rejectedRegistrations,
      waitlistedRegistrations,
      recentMatches,
      topTeams,
    ] = await Promise.all([
      Match.countDocuments({
        tournamentId,
      }),

      Match.countDocuments({
        tournamentId,
        status: "COMPLETED",
      }),

      Match.countDocuments({
        tournamentId,
        status: "SCHEDULED",
      }),

      Match.countDocuments({
        tournamentId,
        status: "LIVE",
      }),

      Match.countDocuments({
        tournamentId,
        status: "CANCELLED",
      }),

      Match.countDocuments({
        tournamentId,
        status: "POSTPONED",
      }),

      Match.countDocuments({
        tournamentId,
        status: "SCHEDULED",
        scheduledAt: {
          $gte: now,
        },
      }),

      TournamentRegistration.countDocuments({
        tournamentId,
      }),

      TournamentRegistration.countDocuments({
        tournamentId,
        status: "APPROVED",
      }),

      TournamentRegistration.countDocuments({
        tournamentId,
        status: "PENDING",
      }),

      TournamentRegistration.countDocuments({
        tournamentId,
        status: "REJECTED",
      }),

      TournamentRegistration.countDocuments({
        tournamentId,
        status: "WAITLISTED",
      }),

      Match.find({
        tournamentId,
      })
        .sort({
          scheduledAt: -1,
        })
        .limit(10)
        .lean(),

      Match.aggregate([
        {
          $match: {
            tournamentId,
            status: "COMPLETED",
          },
        },

        {
          $project: {
            teamAId: 1,
            teamBId: 1,
            winnerTeamId: 1,
          },
        },

        {
          $project: {
            teamIds: ["$teamAId", "$teamBId"],
            winnerTeamId: 1,
          },
        },

        {
          $unwind: "$teamIds",
        },

        {
          $group: {
            _id: "$teamIds",

            matchesPlayed: {
              $sum: 1,
            },

            wins: {
              $sum: {
                $cond: [
                  {
                    $eq: ["$teamIds", "$winnerTeamId"],
                  },
                  1,
                  0,
                ],
              },
            },

            draws: {
              $sum: {
                $cond: [
                  {
                    $eq: ["$winnerTeamId", null],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },

        {
          $addFields: {
            losses: {
              $subtract: [
                "$matchesPlayed",
                {
                  $add: ["$wins", "$draws"],
                },
              ],
            },

            winPercentage: {
              $multiply: [
                {
                  $divide: ["$wins", "$matchesPlayed"],
                },
                100,
              ],
            },
          },
        },

        {
          $sort: {
            wins: -1,
            winPercentage: -1,
            matchesPlayed: -1,
          },
        },

        {
          $limit: 5,
        },

        {
          $lookup: {
            from: "teams",
            localField: "_id",
            foreignField: "_id",
            pipeline: [
              {
                $project: {
                  name: 1,
                  slug: 1,
                  sport: 1,
                },
              },
            ],
            as: "teamDetails",
          },
        },

        {
          $unwind: {
            path: "$teamDetails",
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $project: {
            _id: 0,
            teamId: "$_id",
            teamDetails: 1,
            matchesPlayed: 1,
            wins: 1,
            losses: 1,
            draws: 1,
            winPercentage: {
              $round: ["$winPercentage", 2],
            },
          },
        },
      ]),
    ]);

    const completionPercentage =
      totalMatches > 0
        ? Number(((completedMatches / totalMatches) * 100).toFixed(2))
        : 0;

    const approvalPercentage =
      totalRegistrations > 0
        ? Number(
            ((approvedRegistrations / totalRegistrations) * 100).toFixed(2),
          )
        : 0;

    const participatingTeams = await Match.aggregate([
      {
        $match: {
          tournamentId,
        },
      },

      {
        $project: {
          teamIds: ["$teamAId", "$teamBId"],
        },
      },

      {
        $unwind: "$teamIds",
      },

      {
        $group: {
          _id: "$teamIds",
        },
      },

      {
        $lookup: {
          from: "teams",
          localField: "_id",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                slug: 1,
                sport: 1,
                coachId: 1,
              },
            },
          ],
          as: "team",
        },
      },

      {
        $unwind: "$team",
      },

      {
        $project: {
          _id: 0,
          teamId: "$_id",
          team: 1,
        },
      },
    ]);

    return {
      tournament: {
        _id: tournament._id,
        name: tournament.name,
        slug: tournament.slug,
        sport: tournament.sport,
        format: tournament.format,
        venue: tournament.venue,
        startDate: tournament.startDate,
        endDate: tournament.endDate,
        registrationDeadline: tournament.registrationDeadline,
        status: tournament.status,
      },

      matchStatistics: {
        totalMatches,
        completedMatches,
        scheduledMatches,
        liveMatches,
        upcomingMatches,
        cancelledMatches,
        postponedMatches,
        completionPercentage,
      },

      registrationStatistics: {
        totalRegistrations,
        approvedRegistrations,
        pendingRegistrations,
        rejectedRegistrations,
        waitlistedRegistrations,
        approvalPercentage,
      },

      participatingTeams: {
        total: participatingTeams.length,
        teams: participatingTeams,
      },

      topTeams,

      recentMatches,
    };
  };
}

module.exports = TournamentAnalyticsService;
