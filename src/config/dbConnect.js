const mongoose = require("mongoose");
const dns = require("dns");

const logger = require("../utils/logger");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);

    logger.info("MongoDB connected successfully");
  } catch (error) {
    logger.error("MongoDB connection failed", {
      message: error.message,
    });

    throw error;
  }
};

module.exports = connectDB;
