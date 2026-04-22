import { PrismaClient } from "@prisma/client";
import logger from "../utils/logger";

/**
 * Instantiate Prisma Client
 * This file ensures only one instance of PrismaClient is created
 * across the entire application
 */

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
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
  (prisma as any).$on("query", (e: any) => {
    logger.debug(`Query: ${e.query}`);
    logger.debug(`Params: ${e.params}`);
    logger.debug(`Duration: ${e.duration}ms`);
  });
}

// Log database errors
(prisma as any).$on("error", (e: any) => {
  logger.error(`Database Error: ${e.message}`);
});

// Log database warnings
(prisma as any).$on("warn", (e: any) => {
  logger.warn(`Database Warning: ${e.message}`);
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
