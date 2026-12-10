
const User = require("../../models/user");

const uploadCloudinary = require("../../utils/uploadCloudinary");
const deleteCloudinary = require("../../utils/deleteCloudinary");

const ApiError = require("../../utils/apiError");

class ProfileEjsService {
  static getProfile = async (userId) => {
    const user = await User.findOne({
      _id: userId,
      isDeleted: false,
    }).select("-passwordHash");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    return user;
  };

  static uploadProfilePicture = async (userId, file) => {
    if (!file) {
      throw new ApiError(400, "Please select a profile picture");
    }

    const user = await User.findOne({
      _id: userId,
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const uploadedImage = await uploadCloudinary(
      file.buffer,
      "sportsync/profile-pictures",
    );

    const oldPublicId = user.profileImage?.public_id;

    try {
      user.profileImage = {
        url: uploadedImage.url,
        public_id: uploadedImage.public_id,
      };

      await user.save();
    } catch (error) {
      await deleteCloudinary(uploadedImage.public_id).catch(
        (deleteError) =>
          console.error("Cloudinary rollback failed:", deleteError),
      );

      throw error;
    }

    if (oldPublicId) {
      try {
        await deleteCloudinary(oldPublicId);
      } catch (error) {
        console.error("Old profile image deletion failed:", error);
      }
    }

    return {
      url: uploadedImage.url,
      public_id: uploadedImage.public_id,
    };
  };

  static deleteProfilePicture = async (userId) => {
    const user = await User.findOne({
      _id: userId,
      isDeleted: false,
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const publicId = user.profileImage?.public_id;

    if (!publicId) {
      throw new ApiError(404, "No profile picture found");
    }

    await deleteCloudinary(publicId);

    user.profileImage = {
      url: null,
      public_id: null,
    };

    await user.save();

    return true;
  };
}

module.exports = ProfileEjsService;
