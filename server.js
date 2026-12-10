require("dotenv").config();

const app = require("./src/app");
const http = require("http");

const DBConnect = require("./src/config/dbConnect");
const Redis = require("./src/config/redis");
const logger = require("./src/utils/logger");
const { initializeSocket } = require("./src/socket/socket");
const { sessionMiddleware } = require("./src/app");

const PORT = process.env.PORT || 3070;

const httpServer = http.createServer(app);

initializeSocket(httpServer, sessionMiddleware);

const startServer = async () => {
  try {
    logger.info("Starting Athletix server...");

    logger.info("Connecting MongoDB...");

    await DBConnect();

    logger.info("MongoDB connected successfully.");

    logger.info("Redis connection status:", Redis.status);

    httpServer.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Swagger: http://localhost:${PORT}/api-docs`);
      logger.info("Socket.IO server initialized");
    });
  } catch (error) {
    logger.error("Server startup failed:", error);
    logger.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
