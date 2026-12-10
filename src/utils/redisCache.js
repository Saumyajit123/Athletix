const Redis = require("../config/redis");
const logger = require("../utils/logger");

const DEFAULT_TTL = Number(process.env.REDIS_DEFAULT_TTL) || 300;

class RedisCache {
  static async getCache(key) {
    try {
      const value = await Redis.get(key);

      if (value === null) {
        return null;
      }

      return JSON.parse(value);
    } catch (error) {
      logger.error(error);
      return null;
    }
  }

  static async setCache(key, value, ttl = DEFAULT_TTL) {
    try {
      await Redis.set(key, JSON.stringify(value), "EX", ttl);

      return true;
    } catch (error) {
      logger.error(error);
      return false;
    }
  }

  static async deleteCache(key) {
    try {
      await Redis.del(key);
      return true;
    } catch (error) {
      logger.error(error);
      return false;
    }
  }

  static async deletePattern(pattern) {
    try {
      let cursor = "0";

      do {
        const [nextCursor, keys] = await Redis.scan(
          cursor,
          "MATCH",
          pattern,
          "COUNT",
          100,
        );

        cursor = nextCursor;

        if (keys.length > 0) {
          await Redis.del(...keys);
        }
      } while (cursor !== "0");

      return true;
    } catch (error) {
      logger.error(error);
      throw error;
    }
  }

  static async exists(key) {
    try {
      return (await Redis.exists(key)) === 1;
    } catch (error) {
      logger.error(error);
      return false;
    }
  }
}

module.exports = RedisCache;
