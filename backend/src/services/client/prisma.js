"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
var client_1 = require("@prisma/client");
var logger_1 = __importDefault(require("../utils/logger"));
/**
 * Instantiate Prisma Client
 * This file ensures only one instance of PrismaClient is created
 * across the entire application
 */
var globalForPrisma = global;
exports.prisma = globalForPrisma.prisma ||
    new client_1.PrismaClient({
        log: [
            {
                emit: "event",
                level: "query",
            },
            {
                emit: "event",
                level: "error",
            },
            {
                emit: "event",
                level: "warn",
            },
        ],
    });
// Log database queries in development
if (process.env.NODE_ENV !== "production") {
    exports.prisma.$on("query", function (e) {
        logger_1.default.debug("Query: ".concat(e.query));
        logger_1.default.debug("Params: ".concat(e.params));
        logger_1.default.debug("Duration: ".concat(e.duration, "ms"));
    });
}
// Log database errors
exports.prisma.$on("error", function (e) {
    logger_1.default.error("Database Error: ".concat(e.message));
});
// Log database warnings
exports.prisma.$on("warn", function (e) {
    logger_1.default.warn("Database Warning: ".concat(e.message));
});
if (process.env.NODE_ENV !== "production")
    globalForPrisma.prisma = exports.prisma;
exports.default = exports.prisma;
