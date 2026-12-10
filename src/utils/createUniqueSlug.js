const generateSlug = require("./generateSlug");

const createUniqueSlug = async (Model, value, excludeId = null) => {
  const baseSlug = generateSlug(value);

  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const query = { slug };

    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existing = await Model.findOne(query).select("_id");

    if (!existing) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
};

module.exports = createUniqueSlug;
