"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const test_1 = require("@playwright/test");
exports.default = (0, test_1.defineConfig)({
    testDir: "./tests",
    timeout: 30000,
    retries: 0,
    use: {
        baseURL: "http://localhost:3000",
        trace: "on-first-retry",
        headless: true,
    },
    webServer: {
        command: "npm run dev",
        port: 3000,
        reuseExistingServer: !process.env.CI,
    },
    projects: [
        {
            name: "chromium",
            use: { ...test_1.devices["Desktop Chrome"] },
        },
    ],
});
//# sourceMappingURL=playwright.config.js.map