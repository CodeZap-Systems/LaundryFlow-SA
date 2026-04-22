const path = require("path");
const dotenv = require("dotenv");

module.exports = async () => {
  process.env.NODE_ENV = "test";
  process.env.PORT = "0";

  const envTestPath = path.resolve(__dirname, "../.env.test");
  const envPath = path.resolve(__dirname, "../.env");

  dotenv.config({ path: envTestPath, override: true });
  if (!process.env.DATABASE_URL) {
    dotenv.config({ path: envPath, override: true });
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for integration tests");
  }
};
