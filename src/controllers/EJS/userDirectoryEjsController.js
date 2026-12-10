const UserDirectoryEjsService = require("../../services/EJS/userDirectoryEjsService");

class UserDirectoryEjsController {
  static index = async (req, res, next) => {
    try {
      const type = req.params.type;

      const config = {
        managers: "Manager Management",
        coaches: "Coach Management",
        players: "Player Management",
      };

      const data = await UserDirectoryEjsService.getUsers(
        type,
        req.user,
        req.query,
      );

      return res.render("users/index", {
        title: config[type],
        page: "dashboard",
        activePage: type,
        user: req.user,
        ...data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = UserDirectoryEjsController;
