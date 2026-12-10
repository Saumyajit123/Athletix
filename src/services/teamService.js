const mongoose = require("mongoose");

const Team = require("../models/team");
const User = require("../models/user");
const ApiError = require("../utils/apiError");
const createUniqueSlug = require("../utils/createUniqueSlug");

class TeamService {
  static getTeamQuery = async (identifier) => {
    if (mongoose.Types.ObjectId.isValid(identifier)) {
      return {
        $or: [{ _id: identifier }, { slug: identifier.toLowerCase() }],
      };
    }

    return {
      slug: identifier.toLowerCase(),
    };
  };

  static checkTeamAccess = async (team, userId, role) => {
    if (role === "ADMIN") {
      return true;
    }

    if (role === "MANAGER" && team.managerId.toString() === userId.toString()) {
      return true;
    }

    if (role === "COACH" && team.coachId.toString() === userId.toString()) {
      return true;
    }

    throw new ApiError(403, "You are not authorized to access this team");
  };

  static createTeam = async ({ coachId, name, sport, description }) => {
    const coach = await User.findOne({
      _id: coachId,
      role: "COACH",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    });

    if (!coach) {
      throw new ApiError(
        403,
        "Only approved and active coaches can create teams",
      );
    }

    if (!coach.managerId) {
      throw new ApiError(400, "Coach must be assigned to a manager");
    }

    if (!coach.sports?.includes(sport)) {
      throw new ApiError(
        400,
        "You are not eleigible to create a team for this sport",
      );
    }

    const manager = await User.findOne({
      _id: coach.managerId,
      role: "MANAGER",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    }).select("_id");

    if (!manager) {
      throw new ApiError(400, "Assigned manager is not active");
    }

    const normalizedName = name.trim();

    const existingTeam = await Team.findOne({
      coachId,
      sport,
      name: {
        $regex: `^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    }).collation({
      locale: "en",
      strength: 2,
    });

    if (existingTeam) {
      throw new ApiError(
        409,
        "You already have a team with this name for this sport",
      );
    }

    const slug = await createUniqueSlug(Team, normalizedName);

    try {
      const team = await Team.create({
        name: normalizedName,
        slug,
        sport,
        description,
        coachId,
        managerId: coach.managerId,
        players: [],
      });

      return team;
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(409, "Team name or slug already exists");
      }

      throw error;
    }
  };

  static getAllTeams = async ({
    userId,
    role,
    page = 1,
    limit = 10,
    search,
    sport,
    status,
    sortBy = "createdAt",
    sortOrder = "desc",
  }) => {
    const filter = {};

    if (role === "COACH") {
      filter.coachId = userId;
    } else if (role === "MANAGER") {
      filter.managerId = userId;
    } else if (role !== "ADMIN") {
      throw new ApiError(403, "You are not authorized to view teams");
    }

    if (sport) filter.sport = sport;
    if (status) filter.status = status;

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    const safePage = Number(page);
    const safeLimit = Number(limit);
    const skip = (safePage - 1) * safeLimit;

    const allowedSort = ["createdAt", "updatedAt", "name"];

    const safeSortBy = allowedSort.includes(sortBy) ? sortBy : "createdAt";

    const sort = {
      [safeSortBy]: sortOrder === "asc" ? 1 : -1,
    };

    const [teams, total] = await Promise.all([
      Team.aggregate([
        { $match: filter },
        { $sort: sort },
        { $skip: skip },
        { $limit: safeLimit },

        {
          $lookup: {
            from: "users",
            localField: "coachId",
            foreignField: "_id",
            as: "coach",
          },
        },

        {
          $lookup: {
            from: "users",
            localField: "managerId",
            foreignField: "_id",
            as: "manager",
          },
        },

        {
          $lookup: {
            from: "users",
            localField: "players",
            foreignField: "_id",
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

            coach: {
              $map: {
                input: "$coach",
                as: "c",
                in: {
                  _id: "$$c._id",
                  name: "$$c.name",
                  email: "$$c.email",
                },
              },
            },

            manager: {
              $map: {
                input: "$manager",
                as: "m",
                in: {
                  _id: "$$m._id",
                  name: "$$m.name",
                  email: "$$m.email",
                },
              },
            },

            playerDetails: {
              $map: {
                input: "$playerDetails",
                as: "p",
                in: {
                  _id: "$$p._id",
                  name: "$$p.name",
                  email: "$$p.email",
                  phone: "$$p.phone",
                  sports: "$$p.sports",
                },
              },
            },
          },
        },
      ]),

      Team.countDocuments(filter),
    ]);

    return {
      teams,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / limit),
      },
    };
  };

  static getTeamIdentifier = async ({ identifier, userId, role }) => {
    // const team = await Team.findOne(this.getTeamQuery(identifier)).lean();
    const query = await this.getTeamQuery(identifier);

    const team = await Team.findOne(query).lean();

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    await this.checkTeamAccess(team, userId, role);

    const result = await Team.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(team._id),
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "coachId",
          foreignField: "_id",
          as: "coach",
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "managerId",
          foreignField: "_id",
          as: "manager",
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "players",
          foreignField: "_id",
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

          coach: {
            $map: {
              input: "$coach",
              as: "c",
              in: {
                _id: "$$c._id",
                name: "$$c.name",
                email: "$$c.email",
              },
            },
          },

          manager: {
            $map: {
              input: "$manager",
              as: "m",
              in: {
                _id: "$$m._id",
                name: "$$m.name",
                email: "$$m.email",
              },
            },
          },

          playerDetails: {
            $map: {
              input: "$playerDetails",
              as: "p",
              in: {
                _id: "$$p._id",
                name: "$$p.name",
                email: "$$p.email",
                phone: "$$p.phone",
                sports: "$$p.sports",
              },
            },
          },
        },
      },
    ]);

    return result[0];
  };

  static updateTeam = async ({ identifier, userId, role, data }) => {
    const query = await this.getTeamQuery(identifier);

    const team = await Team.findOne(query);

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    if (role === "COACH") {
      if (team.coachId.toString() !== userId.toString()) {
        throw new ApiError(403, "Only the assigned coach can update this team");
      }
    } else if (role === "MANAGER") {
      if (team.managerId.toString() !== userId.toString()) {
        throw new ApiError(
          403,
          "Only the assigned manager can update this team",
        );
      }
    } else if (role !== "ADMIN") {
      throw new ApiError(403, "You are not authorized to update this team");
    }

    const updateFields = { ...data };

    const requestedSport = data.sport || team.sport;

    if (requestedSport !== team.sport) {
      if (team.players.length > 0) {
        throw new ApiError(
          400,
          "Remove existing players before changing the team sport",
        );
      }

      if (role === "COACH") {
        const coach = await User.findOne({
          _id: userId,
          role: "COACH",
          accountStatus: "ACTIVE",
          approvalStatus: "APPROVED",
          isDeleted: false,
        }).select("sports");

        if (!coach?.sports?.includes(requestedSport)) {
          throw new ApiError(
            400,
            "You are not eligible for the selected sport",
          );
        }
      }
    }

    if (
      data.name &&
      data.name.trim().toLowerCase() !== team.name.toLowerCase()
    ) {
      const normalizedName = data.name.trim();

      const duplicate = await Team.findOne({
        _id: { $ne: team._id },
        coachId: team.coachId,
        sport: requestedSport,
        name: normalizedName,
      }).collation({
        locale: "en",
        strength: 2,
      });

      if (duplicate) {
        throw new ApiError(409, "Team name already exists for this sport");
      }

      updateFields.name = normalizedName;

      updateFields.slug = await createUniqueSlug(
        Team,
        normalizedName,
        team._id,
      );
    }

    if (data.sport) {
      updateFields.sport = requestedSport;
    }

    const updatedTeam = await Team.findByIdAndUpdate(
      team._id,
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    return updatedTeam;
  };

  static addPlayers = async ({ identifier, userId, role, playerIds }) => {
    const query = await this.getTeamQuery(identifier);
    const team = await Team.findOne(query);

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    if (role === "COACH") {
      if (team.coachId.toString() !== userId.toString()) {
        throw new ApiError(403, "You can't manage another coach's team");
      }
    } else if (role === "MANAGER") {
      if (team.managerId.toString() !== userId.toString()) {
        throw new ApiError(403, "You can't manage another manager's team");
      }
    } else if (role !== "ADMIN") {
      throw new ApiError(403, "You are not authorized to manage this team");
    }

    if (team.status !== "ACTIVE") {
      throw new ApiError(400, "Cannot add players to an inactive team");
    }

    const validPlayerIds = playerIds.map(
      (id) => new mongoose.Types.ObjectId(id),
    );

    if (new Set(validPlayerIds.map(String)).size !== validPlayerIds.length) {
      throw new ApiError(400, "Duplicate player IDs provided");
    }

    const existingPlayers = team.players.map((id) => id.toString());

    const duplicates = validPlayerIds.filter((id) =>
      existingPlayers.includes(id.toString()),
    );

    if (duplicates.length > 0) {
      throw new ApiError(
        409,
        "One or more players already belong to this team",
      );
    }

    const players = await User.find({
      _id: { $in: validPlayerIds },
      role: "PLAYER",
      approvalStatus: "APPROVED",
      accountStatus: "ACTIVE",
      isDeleted: false,
    }).select("_id sports managerId");

    if (players.length !== validPlayerIds.length) {
      throw new ApiError(
        400,
        "One or more players are invalid, inactive or not approved",
      );
    }

    for (const player of players) {
      if (!player.sports?.includes(team.sport)) {
        throw new ApiError(
          400,
          `Player ${player._id} is not eligible for ${team.sport}`,
        );
      }

      if (
        !player.managerId ||
        player.managerId.toString() !== team.managerId.toString()
      ) {
        throw new ApiError(
          403,
          `Player ${player._id} is not assigned to this team's manager`,
        );
      }
    }

    const updatedTeam = await Team.findByIdAndUpdate(
      team._id,
      {
        $addToSet: {
          players: { $each: validPlayerIds },
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    return updatedTeam;
  };

  static removePlayer = async ({ identifier, coachId, playerId }) => {
    // const team = await Team.findOne(this.getTeamQuery(identifier));

    const query = await this.getTeamQuery(identifier);
    const team = await Team.findOne(query);

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    if (team.coachId.toString() !== coachId.toString()) {
      throw new ApiError(403, "You cannot manage another coach's team");
    }

    const playerExists = team.players.some(
      (id) => id.toString() === playerId.toString(),
    );

    if (!playerExists) {
      throw new ApiError(404, "Player does not belong to this team");
    }

    const updatedTeam = await Team.findByIdAndUpdate(
      team.id,
      {
        $pull: {
          palyers: new mongoose.Types.ObjectId(playerId),
        },
      },
      {
        new: true,
      },
    );

    return updatedTeam;
  };

  static async deleteTeam({ identifier, userId, role }) {
    // const team = await Team.findOne(this.getTeamQuery(identifier));

    const query = await this.getTeamQuery(identifier);
    const team = await Team.findOne(query);

    if (!team) {
      throw new ApiError(404, "Team not found");
    }

    if (role !== "ADMIN") {
      if (role !== "COACH" || team.coachId.toString() !== userId.toString()) {
        throw new ApiError(
          403,
          "Only the assigned coach or Admin can delete this team",
        );
      }
    }

    if (team.players.length > 0) {
      throw new ApiError(400, "Remove all players before deleting the team");
    }

    await Team.findByIdAndDelete(team._id);

    return team;
  }
}

module.exports = TeamService;
