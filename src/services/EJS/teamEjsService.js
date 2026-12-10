const mongoose = require("mongoose");
const Team = require("../../models/team");
const User = require("../../models/user");
const ApiError = require("../../utils/apiError");

class TeamEjsService {
  static getRole = (user) =>
    String(user?.role || user?.roleName || "").toUpperCase();

  static getUserId = (user) => user?._id || user?.id;

  static ensureWriteAccess = (user) => {
    const role = this.getRole(user);

    if (!["ADMIN", "MANAGER"].includes(role)) {
      throw new ApiError(403, "Only Admin and Manager can manage teams");
    }

    return role;
  };

  static getScope = (user) => {
    const role = this.getRole(user);
    const userId = this.getUserId(user);

    if (!userId) {
      throw new ApiError(401, "User ID is missing");
    }

    switch (role) {
      case "ADMIN":
        return {};

      case "MANAGER":
        return { managerId: userId };

      case "COACH":
        return { coachId: userId };

      case "PLAYER":
        return { players: userId };

      default:
        throw new ApiError(403, "You are not authorized to access teams");
    }
  };

  static escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  static findTeamQuery = (identifier) => {
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      return { _id: identifier };
    }

    return { slug: identifier };
  };

  static getSelectedPlayers = (players) => {
    if (!players) return [];

    const selected = Array.isArray(players) ? players : [players];

    return [...new Set(selected.map(String).filter(Boolean))];
  };

  static getTeamFormData = async (user) => {
    this.ensureWriteAccess(user);

    const role = this.getRole(user);

    const userFilter = {
      isDeleted: { $ne: true },
      isBlocked: { $ne: true },
      isActive: true,
      approvalStatus: "APPROVED",
    };

    if (role === "MANAGER") {
      userFilter.managerId = this.getUserId(user);
    }

    const [coaches, players] = await Promise.all([
      User.find({ ...userFilter, role: "COACH" })
        .select("name email sports profileImage")
        .sort({ name: 1 })
        .lean(),

      User.find({ ...userFilter, role: "PLAYER" })
        .select("name email sports profileImage")
        .sort({ name: 1 })
        .lean(),
    ]);

    return { coaches, players };
  };

  static getTeams = async (user, query = {}) => {
    const scope = this.getScope(user);

    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const search = String(query.search || "").trim();
    const status = ["ACTIVE", "INACTIVE"].includes(query.status)
      ? query.status
      : "";

    const filter = { ...scope };

    if (status) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = this.escapeRegex(search);

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { slug: { $regex: escapedSearch, $options: "i" } },
        { sport: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const [teams, total, active, inactive] = await Promise.all([
      Team.aggregate([
        { $match: filter },
        {
          $lookup: {
            from: "users",
            localField: "coachId",
            foreignField: "_id",
            pipeline: [
              {
                $project: {
                  name: 1,
                  email: 1,
                  profileImage: 1,
                  sports: 1,
                },
              },
            ],
            as: "coach",
          },
        },
        {
          $project: {
            name: 1,
            slug: 1,
            sport: 1,
            status: 1,
            players: 1,
            coach: { $arrayElemAt: ["$coach", 0] },
            createdAt: 1,
          },
        },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ]),

      Team.countDocuments(filter),
      Team.countDocuments({ ...scope, status: "ACTIVE" }),
      Team.countDocuments({ ...scope, status: "INACTIVE" }),
    ]);

    return {
      teams,
      stats: {
        total,
        active,
        inactive,
      },
      filters: {
        search,
        status,
      },
      pagination: {
        page,
        pages: Math.ceil(total / limit),
        total,
      },
    };
  };

  static getTeamDetails = async (identifier, user) => {
    if (!identifier) {
      throw new ApiError(400, "Team identifier is required");
    }

    const scope = this.getScope(user);

    const identifierMatch = mongoose.Types.ObjectId.isValid(identifier)
      ? { _id: new mongoose.Types.ObjectId(identifier) }
      : { slug: identifier };

    const teams = await Team.aggregate([
      {
        $match: {
          ...identifierMatch,
          ...scope,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "coachId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                email: 1,
                sports: 1,
                profileImage: 1,
              },
            },
          ],
          as: "coach",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "managerId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                email: 1,
                profileImage: 1,
              },
            },
          ],
          as: "manager",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "players",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
                email: 1,
                profileImage: 1,
                sports: 1,
                approvalStatus: 1,
              },
            },
          ],
          as: "playerDetails",
        },
      },
      {
        $project: {
          name: 1,
          slug: 1,
          sport: 1,
          description: 1,
          status: 1,
          players: 1,
          createdAt: 1,
          updatedAt: 1,
          coach: { $arrayElemAt: ["$coach", 0] },
          manager: { $arrayElemAt: ["$manager", 0] },
          playerDetails: 1,
        },
      },
    ]);

    if (!teams.length) {
      throw new ApiError(404, "Team not found");
    }

    return teams[0];
  };

  static createTeam = async (data, user) => {
    const role = this.ensureWriteAccess(user);
    const userId = this.getUserId(user);

    const name = String(data.name || "").trim();
    const sport = String(data.sport || "").trim();

    if (!name || !sport) {
      throw new ApiError(400, "Team name and sport are required");
    }

    if (name.length < 2 || name.length > 80) {
      throw new ApiError(400, "Team name must be between 2 and 80 characters");
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!slug) {
      throw new ApiError(400, "Please provide a valid team name");
    }

    if (await Team.findOne({ slug }).lean()) {
      throw new ApiError(409, "A team with this name already exists");
    }

    const { coaches, players: availablePlayers } =
      await this.getTeamFormData(user);

    const validCoachIds = coaches.map((coach) => String(coach._id));
    const validPlayerIds = availablePlayers.map((player) => String(player._id));

    const coachId = data.coachId ? String(data.coachId) : null;
    const selectedPlayers = this.getSelectedPlayers(data.players);

    if (coachId && !validCoachIds.includes(coachId)) {
      throw new ApiError(400, "Invalid coach selected");
    }

    if (selectedPlayers.some((id) => !validPlayerIds.includes(id))) {
      throw new ApiError(400, "One or more selected players are invalid");
    }

    let managerId = userId;

    if (role === "ADMIN" && data.managerId) {
      if (!mongoose.Types.ObjectId.isValid(data.managerId)) {
        throw new ApiError(400, "Invalid manager selected");
      }

      const manager = await User.findOne({
        _id: data.managerId,
        role: "MANAGER",
        isDeleted: { $ne: true },
        isBlocked: { $ne: true },
        isActive: true,
        approvalStatus: "APPROVED",
      }).select("_id");

      if (!manager) {
        throw new ApiError(400, "Selected manager is not available");
      }

      managerId = manager._id;
    }

    return Team.create({
      name,
      slug,
      sport,
      coachId,
      players: selectedPlayers,
      managerId,
      status: data.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    });
  };

  static updateTeam = async (teamId, data, user) => {
    this.ensureWriteAccess(user);

    if (!teamId) {
      throw new ApiError(400, "Team identifier is required");
    }

    const scope = this.getScope(user);

    const team = await Team.findOne({
      ...this.findTeamQuery(teamId),
      ...scope,
    });

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    const { coaches, players } = await this.getTeamFormData(user);

    if (data.name !== undefined) {
      const name = String(data.name).trim();

      if (name.length < 2 || name.length > 80) {
        throw new ApiError(
          400,
          "Team name must be between 2 and 80 characters",
        );
      }

      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      if (!slug) {
        throw new ApiError(400, "Please provide a valid team name");
      }

      const duplicate = await Team.findOne({
        slug,
        _id: { $ne: team._id },
      }).lean();

      if (duplicate) {
        throw new ApiError(409, "A team with this name already exists");
      }

      team.name = name;
      team.slug = slug;
    }

    if (data.sport !== undefined) {
      const sport = String(data.sport).trim();

      if (!sport) {
        throw new ApiError(400, "Sport is required");
      }

      team.sport = sport;
    }

    if (data.coachId !== undefined) {
      const coachId = data.coachId ? String(data.coachId) : null;

      if (coachId && !coaches.some((coach) => String(coach._id) === coachId)) {
        throw new ApiError(400, "Invalid coach selected");
      }

      team.coachId = coachId;
    }

    if (data.players !== undefined) {
      const selectedPlayers = this.getSelectedPlayers(data.players);
      const validIds = players.map((player) => String(player._id));

      if (selectedPlayers.some((id) => !validIds.includes(id))) {
        throw new ApiError(400, "One or more selected players are invalid");
      }

      team.players = selectedPlayers;
    }

    if (data.status !== undefined) {
      if (!["ACTIVE", "INACTIVE"].includes(data.status)) {
        throw new ApiError(400, "Invalid team status");
      }

      team.status = data.status;
    }

    await team.save();

    return team;
  };

  static deleteTeam = async (teamId, user) => {
    this.ensureWriteAccess(user);

    if (!teamId) {
      throw new ApiError(400, "Team identifier is required");
    }

    const scope = this.getScope(user);

    const team = await Team.findOneAndDelete({
      ...this.findTeamQuery(teamId),
      ...scope,
    });

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    return team;
  };
}

module.exports = TeamEjsService;
