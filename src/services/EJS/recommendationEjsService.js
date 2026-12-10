const Team = require("../../models/team");
const RecommendationService = require("../recommendationService");
const ApiError = require("../../utils/apiError");

class RecommendationEjsService {
  static getDashboardData = async (coachId, query = {}) => {
    const teams = await Team.find({
      coachId,
      status: "ACTIVE",
    })
      .select("_id name sport players")
      .sort({ name: 1 })
      .lean();

    const allowedSorts = ["rating", "matches", "recent"];

    const filters = {
      sport: query.sport || "",
      minRating: Math.min(10, Math.max(0, Number(query.minRating) || 0)),
      minMatches: Math.max(0, parseInt(query.minMatches, 10) || 0),
      sort: allowedSorts.includes(query.sort) ? query.sort : "rating",
      page: Math.max(1, parseInt(query.page, 10) || 1),
      limit: 10,
      teamId: query.teamId || "",
    };

    const [playerResult, topTalent] = await Promise.all([
      RecommendationService.getPlayers({
        sport: filters.sport || undefined,
        minRating: filters.minRating,
        minMatches: filters.minMatches,
        page: filters.page,
        limit: filters.limit,
        sort: filters.sort,
      }),

      filters.sport
        ? RecommendationService.getTopTalent({
            sport: filters.sport,
            minRating: filters.minRating,
            minMatches: filters.minMatches,
            limit: 5,
          })
        : Promise.resolve([]),
    ]);

    let selectedTeam = null;
    let suggestedPlayers = [];

    if (filters.teamId) {
      selectedTeam = teams.find(
        (team) => team._id.toString() === filters.teamId,
      );

      if (!selectedTeam) {
        throw new ApiError(404, "Team not found or access denied");
      }

      const suggestionResult =
        await RecommendationService.suggestedPlayersForTeam({
          teamId: selectedTeam._id,
          minRating: filters.minRating,
          minMatches: filters.minMatches,
          limit: 10,
        });

      suggestedPlayers = suggestionResult.suggestedPlayers;
    }

    return {
      players: playerResult.players,
      pagination: playerResult.pagination,
      teams,
      selectedTeam,
      suggestedPlayers,
      topTalent,
      filters,
    };
  };

  static getPlayerProfile = async (identifier) => {
    return RecommendationService.playerTalentProfile(identifier);
  };
}

module.exports = RecommendationEjsService;
