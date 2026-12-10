const cloudinary = require("../config/cloudinary");

const deleteCloudinary = async (publicId) => {
  if (!publicId) {
    return null;
  }

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });

  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Failed to delete Cloudinary image");
  }

  return result;
};

module.exports = deleteCloudinary;
