"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
const logger_1 = __importDefault(require("../utils/logger"));
/**
 * Instantiate Prisma Client
 * This file ensures only one instance of PrismaClient is created
 * across the entire application
 */
const globalForPrisma = global;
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
    exports.prisma.$on("query", (e) => {
        logger_1.default.debug(`Query: ${e.query}`);
        logger_1.default.debug(`Params: ${e.params}`);
        logger_1.default.debug(`Duration: ${e.duration}ms`);
    });
}
// Log database errors
exports.prisma.$on("error", (e) => {
    logger_1.default.error(`Database Error: ${e.message}`);
});
// Log database warnings
exports.prisma.$on("warn", (e) => {
    logger_1.default.warn(`Database Warning: ${e.message}`);
});
if (process.env.NODE_ENV !== "production")
    globalForPrisma.prisma = exports.prisma;
exports.default = exports.prisma;
//# sourceMappingURL=prisma.js.map