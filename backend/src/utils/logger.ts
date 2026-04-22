/**
 * Winston Logger Configuration
 * Structured logging for all application events
 */

import winston from "winston";

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: { service: "laundryflow-api" },
  transports: [
    // Write all logs to console in development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(
          ({ level, message, timestamp, ...meta }) =>
            `${timestamp} [${level}]: ${message} ${
              Object.keys(meta).length > 1 ? JSON.stringify(meta, null, 2) : ""
            }`,
        ),
      ),
    }),
    // Write errors to file
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
    }),
    // Write all logs to file
    new winston.transports.File({
      filename: "logs/combined.log",
    }),
  ],
});

// Create logs directory if it doesn't exist
import fs from "fs";
if (!fs.existsSync("logs")) {
  fs.mkdirSync("logs");
}

export default logger;
