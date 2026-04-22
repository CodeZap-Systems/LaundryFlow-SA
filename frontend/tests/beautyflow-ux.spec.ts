import { test, expect } from "@playwright/test";

/**
 * BeautyFlow UX Test Suite
 * Focus: Signup QR, Signup Flow, and Appointments
 */
test.describe("BeautyFlow UX Journey", () => {
  // 1. Signup QR Journey
  test("should display a QR code for Beauty signup", async ({ page }) => {
    await page.goto("/beautyflow/signup-qr");
    await expect(page.getByText("Beauty Signup QR")).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Copy Link/i }),
    ).toBeVisible();
  });

  // 2. Signup Flow
  test("should allow a user to sign up for Beauty services", async ({
    page,
  }) => {
    await page.goto("/beautyflow/signup");
    await expect(page.getByText("Sign Up for Beauty Services")).toBeVisible();
    await page.fill('input[placeholder="Full Name"]', "Test User");
    await page.fill('input[placeholder="Email"]', "testuser@example.com");
    await page.fill('input[placeholder="Phone Number"]', "0712345678");
    await page.fill('input[placeholder="Password"]', "testpass123");
    await page.getByRole("button", { name: /Sign Up/i }).click();
    await expect(page.getByText(/Signup successful/i)).toBeVisible();
  });

  // 3. Appointments Page Loads
  test("should load Beauty appointments page", async ({ page }) => {
    await page.goto("/beautyflow/appointments");
    await expect(
      page.getByText(/Appointments|Confirmed|In Progress|Completed|Cancelled/i),
    ).toBeVisible();
  });
});
