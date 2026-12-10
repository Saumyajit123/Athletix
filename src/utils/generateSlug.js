const slugify = require("slugify");

const generateSlug = (value) => {
  return slugify(value, {
    lower: true,
    strict: true,
    trim: true,
    replacement: "-",
  });
};

module.exports = generateSlug;
