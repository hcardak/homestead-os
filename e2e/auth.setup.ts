import { test as setup, expect } from "@playwright/test";
import path from "path";

const authFile = path.join(__dirname, ".auth/user.json");

setup("authenticate", async ({ page }) => {
  // Navigate to login page
  await page.goto("/login");

  // Fill in credentials (use test account)
  await page.fill('input[type="email"]', process.env.TEST_USER_EMAIL || "test@example.com");
  await page.fill('input[type="password"]', process.env.TEST_USER_PASSWORD || "testpassword123");

  // Click login button
  await page.click('button[type="submit"]');

  // Wait for navigation to dashboard
  await page.waitForURL("/dashboard", { timeout: 30000 });

  // Verify we're logged in
  await expect(page.locator("text=Dashboard")).toBeVisible();

  // Save authentication state
  await page.context().storageState({ path: authFile });
});
