const ProfileEjsService = require("../../services/EJS/profileEjsService");

class ProfileEjsController {
  static profile = async (req, res, next) => {
    try {
      const user = await ProfileEjsService.getProfile(req.user._id);

      return res.render("profile/profile", {
        title: "My Profile | Athletix",
        page: "profile",
        activePage: "profile",
        user: req.user,
        success: req.query.success || null,
        csrfToken: req.session.csrfToken,
      });
    } catch (error) {
      next(error);
    }
  };

  static uploadProfilePicture = async (req, res, next) => {
    try {
      await ProfileEjsService.uploadProfilePicture(req.user._id, req.file);

      return res.redirect("/profile?success=picture-uploaded");
    } catch (error) {
      next(error);
    }
  };

  static deleteProfilePicture = async (req, res, next) => {
    try {
      await ProfileEjsService.deleteProfilePicture(req.user._id);

      return res.redirect("/profile?success=picture-deleted");
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ProfileEjsController;
