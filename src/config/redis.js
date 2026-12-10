const Redis = require("ioredis");
const logger = require("../utils/logger");

let redis;

if (process.env.REDIS_URL) {
  // Production: Render Redis
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 10) return null;
      return Math.min(times * 1000, 10000);
    },
  });
} else {
  // Local development: localhost Redis
  redis = new Redis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT || 6379),
    maxRetriesPerRequest: 3,
  });
}

redis.on("connect", () => {
  logger.info("Redis connected successfully");
});

redis.on("ready", () => {
  logger.info("Redis ready");
});

redis.on("error", (error) => {
  logger.error("Redis error:", error.message);
});

redis.on("close", () => {
  logger.info("Redis connection closed");
});

redis.on("reconnecting", () => {
  logger.info("Redis reconnecting...");
});

module.exports = redis;
