// backend/jest.config.js
module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/integration/**/*.test.(js|ts)"],
  verbose: true,
  forceExit: true,
  clearMocks: true,
  restoreMocks: true,
  transform: {
    "^.+\\.(ts|tsx)$": "ts-jest",
  },
  moduleFileExtensions: ["js", "ts", "json", "node"],
  globals: {
    "ts-jest": {
      tsconfig: "tsconfig.json",
    },
  },
  setupFiles: ["<rootDir>/tests/setupEnv.js"],
  globalSetup: "<rootDir>/tests/globalSetup.js",
  globalTeardown: "<rootDir>/tests/globalTeardown.js",
};
