const RankingService = require("../rankingService");
const Team = require("../../models/team");
const Tournament = require("../../models/tournament");

class RankingEjsService {
  static getRankings = async (query = {}) => {
    const filters = {
      page: Number(query.page) || 1,
      limit: 10,
      sport: query.sport || "",
      tournament: query.tournament || "",
      team: query.team || "",
      sort: query.sort || "score",
    };

    const [result, teams, tournaments] = await Promise.all([
      RankingService.getRankings(filters),

      Team.find({ status: "ACTIVE" })
        .select("name slug sport")
        .sort({ name: 1 })
        .lean(),

      Tournament.find({
        status: { $in: ["APPROVED", "ONGOING", "COMPLETED"] },
      })
        .select("name slug sport status")
        .sort({ startDate: -1 })
        .lean(),
    ]);

    const filtersQuery = new URLSearchParams();

    if (filters.sport) filtersQuery.set("sport", filters.sport);
    if (filters.tournament) {
      filtersQuery.set("tournament", filters.tournament);
    }
    if (filters.team) filtersQuery.set("team", filters.team);
    if (filters.sort) filtersQuery.set("sort", filters.sort);

    return {
      rankings: result.rankings,
      pagination: result.pagination,
      teams,
      tournaments,
      filters,
      filtersQuery: filtersQuery.toString(),
    };
  };

  static getPlayerDetails = async (identifier) => {
    return RankingService.getPlayerStatistics(identifier);
  };
}

module.exports = RankingEjsService;
