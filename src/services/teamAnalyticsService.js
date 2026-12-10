const Team = require("../models/team");
const Match = require("../models/match");
const ApiError = require("../utils/apiError");

class TeamAnalyticsService {
  static findTeam = async (identifier) => {
    let team;

    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      team = await Team.findById(identifier);
    } else {
      team = await Team.findOne({
        slug: identifier.toLowerCase(),
      });
    }
    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    return team;
  };

  static getTeamAnalytics = async (identifier) => {
    const team = await this.findTeam(identifier);

    const teamId = team._id;

    const now = new Date();

    const [
      totalMatches,
      completedMatches,
      wins,
      losses,
      draws,
      upcomingMatches,
      liveMatches,
      recentMatches,
    ] = await Promise.all([
      Match.countDocuments({
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      }),

      Match.countDocuments({
        status: "COMPLETED",
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      }),

      Match.countDocuments({
        status: "COMPLETED",
        winnerTeamId: teamId,
      }),

      Match.countDocuments({
        status: "COMPLETED",
        winnerTeamId: {
          $ne: teamId,
          $exists: true,
        },
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      }),

      Match.countDocuments({
        status: "COMPLETED",
        winnerTeamId: null,
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      }),

      Match.countDocuments({
        status: "SCHEDULED",
        scheduledAt: {
          $gte: now,
        },
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      }),

      Match.countDocuments({
        status: "LIVE",
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      }),

      Match.find({
        $or: [{ teamAId: teamId }, { teamBId: teamId }],
      })
        .sort({
          scheduledAt: -1,
        })
        .limit(10)
        .lean(),
    ]);

    const winPercentage =
      completedMatches > 0
        ? Number(((wins / completedMatches) * 100).toFixed(2))
        : 0;

    const lossPercentage =
      completedMatches > 0
        ? Number(((losses / completedMatches) * 100).toFixed(2))
        : 0;

    const drawPercentage =
      completedMatches > 0
        ? Number(((draws / completedMatches) * 100).toFixed(2))
        : 0;

    return {
      team: {
        _id: team._id,
        name: team.name,
        slug: team.slug,
        sport: team.sport,
        status: team.status,
        coachId: team.coachId,
        managerId: team.managerId,
        playerCount: team.players?.length || 0,
      },

      statistics: {
        totalMatches,
        completedMatches,
        wins,
        losses,
        draws,
        upcomingMatches,
        liveMatches,
      },

      percentages: {
        winPercentage,
        lossPercentage,
        drawPercentage,
      },

      recentMatches,
    };
  };
}

module.exports = TeamAnalyticsService;
