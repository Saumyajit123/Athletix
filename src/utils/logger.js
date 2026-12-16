const winston = require("winston");

const transports = [new winston.transports.Console()];

// File logging only during local development
if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
  const fs = require("fs");
  const path = require("path");

  const logDirectory = path.join(process.cwd(), "logs");

  if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory, {
      recursive: true,
    });
  }

  transports.push(
    new winston.transports.File({
      filename: path.join(logDirectory, "error.log"),
      level: "error",
    }),

    new winston.transports.File({
      filename: path.join(logDirectory, "combined.log"),
    }),
  );
}

const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",

  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({
      stack: true,
    }),
    winston.format.json(),
  ),

  transports,
});

module.exports = logger;
