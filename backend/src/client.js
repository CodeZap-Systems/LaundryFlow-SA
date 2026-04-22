const { PrismaClient } = require("@prisma/client");

// Create singleton instance to avoid multiple connections
let prisma;

if (process.env.NODE_ENV === "production") {
  prisma = new PrismaClient();
} else {
  // Reuse Prisma instance in development to prevent too many instances
  if (!global.prisma) {
    global.prisma = new PrismaClient();
  }
  prisma = global.prisma;
}

module.exports = prisma;
