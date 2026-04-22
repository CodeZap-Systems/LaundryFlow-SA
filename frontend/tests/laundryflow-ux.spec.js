"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const test_1 = require("@playwright/test");
/**
 * Zula LaundryFlow UX Test Suite
 * Focus: WhatsApp-native Journey & Operator Workflow
 */
test_1.test.describe("LaundryFlow UX Journey", () => {
    // 1. WhatsApp Customer Journey (The "Front-End")
    (0, test_1.test)("should complete a 5kg Wash & Fold booking via WhatsApp", async ({ page, }) => {
        await page.goto("/whatsapp-simulator/laundry-flow");
        await (0, test_1.expect)(page.getByText("WhatsApp Simulator: LaundryFlow")).toBeVisible();
        await page.fill("textarea", "I'd like to book a 5kg Wash & Fold");
        await page.getByRole("button", { name: /Send/i }).click();
        await (0, test_1.expect)(page.getByText(/Booking received/i)).toBeVisible();
    });
    // 2. Operator & Driver Flow (The "Back-End")
    (0, test_1.test)("should allow operator to assign driver and trigger status updates", async ({ page, }) => {
        // Login to Operator Dashboard [cite: 57]
        await page.goto("/laundry/orders");
        // Verify New Order Card appears
        const orderCard = page.locator(".order-card", { hasText: "ZL-28491" });
        await (0, test_1.expect)(orderCard).toBeVisible();
        await (0, test_1.expect)(orderCard).toContainText("PAID"); // [cite: 64]
        // One-tap Driver Assignment [cite: 58]
        await orderCard.getByRole("button", { name: /Assign Driver/i }).click();
        await page.getByText("Sipho").click();
        // Verify status transition [cite: 60]
        await (0, test_1.expect)(orderCard).toContainText("Driver Assigned");
    });
    // 3. Accounting & Sync Validation [cite: 66, 138]
    (0, test_1.test)("should verify Sage/Xero nightly sync readiness", async ({ page }) => {
        await page.goto("/accounting");
        // Check if Sage OAuth is active [cite: 138]
        const syncStatus = page.locator("#sage-sync-status");
        await (0, test_1.expect)(syncStatus).toContainText("Connected");
        // Trigger manual sync for the test order [cite: 66]
        await page.getByRole("button", { name: /Sync Now/i }).click();
        await (0, test_1.expect)(page.getByText(/Invoice ZL-28491 exported/i)).toBeVisible();
    });
});
//# sourceMappingURL=laundryflow-ux.spec.js.map