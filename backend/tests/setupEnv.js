process.env.NODE_ENV = "test";
process.env.PORT = "0";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-jwt-secret-with-32-characters-minimum";
