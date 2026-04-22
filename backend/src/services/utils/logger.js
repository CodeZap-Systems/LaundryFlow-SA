"use strict";
/**
 * Winston Logger Configuration
 * Structured logging for all application events
 */
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
var winston_1 = __importDefault(require("winston"));
var logger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || "info",
    format: winston_1.default.format.combine(winston_1.default.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json()),
    defaultMeta: { service: "laundryflow-api" },
    transports: [
        // Write all logs to console in development
        new winston_1.default.transports.Console({
            format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.printf(function (_a) {
                var level = _a.level, message = _a.message, timestamp = _a.timestamp, meta = __rest(_a, ["level", "message", "timestamp"]);
                return "".concat(timestamp, " [").concat(level, "]: ").concat(message, " ").concat(Object.keys(meta).length > 1 ? JSON.stringify(meta, null, 2) : "");
            })),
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
var fs_1 = __importDefault(require("fs"));
if (!fs_1.default.existsSync("logs")) {
    fs_1.default.mkdirSync("logs");
}
exports.default = logger;
