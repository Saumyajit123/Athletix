const mongoose = require("mongoose");
const logger = require("../utils/logger");

let connectionPromise = null;

const connectDB = async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      return mongoose.connection;
    }

    if (!process.env.MONGO_URL) {
      throw new Error("MONGO_URL is missing");
    }

    if (!connectionPromise) {
      connectionPromise = mongoose
        .connect(process.env.MONGO_URL, {
          serverSelectionTimeoutMS: 15000,
          connectTimeoutMS: 15000,
          socketTimeoutMS: 45000,
        })
        .then((connection) => {
          logger.info("MongoDB connected successfully");
          return connection;
        })
        .catch((error) => {
          connectionPromise = null;

          logger.error("MongoDB connection failed", {
            message: error.message,
          });

          throw error;
        });
    }

    return await connectionPromise;
  } catch (error) {
    logger.error("Database initialization error", {
      message: error.message,
    });

    throw error;
  }
};

mongoose.connection.on("connected", () => {
  console.log("MONGODB STATUS: CONNECTED");
});

mongoose.connection.on("disconnected", () => {
  console.log("MONGODB STATUS: DISCONNECTED");
});

mongoose.connection.on("error", (error) => {
  console.error("MONGODB CONNECTION ERROR:", error.message);
});

module.exports = connectDB;
