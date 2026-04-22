"use strict";
/**
 * Winston Logger Configuration
 * Structured logging for all application events
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const winston_1 = __importDefault(require("winston"));
const logger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: winston_1.default.format.combine(winston_1.default.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json()),
    defaultMeta: { service: "laundryflow-api" },
    transports: [
        // Write all logs to console in development
        new winston_1.default.transports.Console({
            format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.printf(({ level, message, timestamp, ...meta }) => `${timestamp} [${level}]: ${message} ${Object.keys(meta).length > 1 ? JSON.stringify(meta, null, 2) : ""}`)),
        }),
        // Write errors to file
        new winston_1.default.transports.File({
            filename: "logs/error.log",
            level: "error",
        }),
        // Write all logs to file
        new winston_1.default.transports.File({
            filename: "logs/combined.log",
        }),
    ],
});
// Create logs directory if it doesn't exist
const fs_1 = __importDefault(require("fs"));
if (!fs_1.default.existsSync("logs")) {
    fs_1.default.mkdirSync("logs");
}
exports.default = logger;
//# sourceMappingURL=logger.js.map