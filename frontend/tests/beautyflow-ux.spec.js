"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const test_1 = require("@playwright/test");
/**
 * BeautyFlow UX Test Suite
 * Focus: Signup QR, Signup Flow, and Appointments
 */
test_1.test.describe("BeautyFlow UX Journey", () => {
    // 1. Signup QR Journey
    (0, test_1.test)("should display a QR code for Beauty signup", async ({ page }) => {
        await page.goto("/beautyflow/signup-qr");
        await (0, test_1.expect)(page.getByText("Beauty Signup QR")).toBeVisible();
        await (0, test_1.expect)(page.locator("canvas")).toBeVisible();
        await (0, test_1.expect)(page.getByRole("button", { name: /Copy Link/i })).toBeVisible();
    });
    // 2. Signup Flow
    (0, test_1.test)("should allow a user to sign up for Beauty services", async ({ page, }) => {
        await page.goto("/beautyflow/signup");
        await (0, test_1.expect)(page.getByText("Sign Up for Beauty Services")).toBeVisible();
        await page.fill('input[placeholder="Full Name"]', "Test User");
        await page.fill('input[placeholder="Email"]', "testuser@example.com");
        await page.fill('input[placeholder="Phone Number"]', "0712345678");
        await page.fill('input[placeholder="Password"]', "testpass123");
        await page.getByRole("button", { name: /Sign Up/i }).click();
        await (0, test_1.expect)(page.getByText(/Signup successful/i)).toBeVisible();
    });
    // 3. Appointments Page Loads
    (0, test_1.test)("should load Beauty appointments page", async ({ page }) => {
        await page.goto("/beautyflow/appointments");
        await (0, test_1.expect)(page.getByText(/Appointments|Confirmed|In Progress|Completed|Cancelled/i)).toBeVisible();
    });
});
//# sourceMappingURL=beautyflow-ux.spec.js.map