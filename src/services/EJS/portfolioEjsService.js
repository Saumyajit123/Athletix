const Performance = require("../../models/performance");
const Team = require("../../models/team");
const TournamentRegistration = require("../../models/tournamentRegistration");

class PortfolioEjsService {
  static async getPortfolio(user) {
    const [teams, performances, registrations] = await Promise.all([
      Team.find({
        players: user._id,
      })
        .select("name sport status")
        .sort({ createdAt: -1 })
        .lean(),

      Performance.find({
        playerId: user._id,
      })
        .populate("matchId", "name slug scheduledAt")
        .populate("teamId", "name sport")
        .populate("tournamentId", "name")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),

      TournamentRegistration.find({
        playerId: user._id,
      })
        .populate("tournamentId", "name sport startDate endDate status")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const ratings = performances
      .map((item) => Number(item.rating))
      .filter((value) => Number.isFinite(value));

    const averageRating = ratings.length
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : 0;

    return {
      teams,
      performances,
      registrations,
      stats: {
        totalTeams: teams.length,
        totalPerformances: performances.length,
        totalTournaments: registrations.length,
        averageRating: averageRating.toFixed(1),
      },
    };
  }
}

module.exports = PortfolioEjsService;
