import { test, expect } from "@playwright/test";

test.describe("Authentication - Authenticated User", () => {
  test.describe("Dashboard Access", () => {
    test("should access dashboard when authenticated", async ({ page }) => {
      await page.goto("/dashboard");

      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.locator("h1, h2").first()).toBeVisible();
    });

    test("should display user information", async ({ page }) => {
      await page.goto("/dashboard");

      // Should show some user indicator (avatar, name, etc.)
      await expect(
        page.locator('[data-testid="user-menu"]').or(page.locator('[aria-label*="user"]')).or(page.locator("text=Profile"))
      ).toBeVisible();
    });
  });

  test.describe("Navigation", () => {
    test("should navigate to tasks page", async ({ page }) => {
      await page.goto("/dashboard");

      await page.click('a[href*="tasks"]');
      await expect(page).toHaveURL(/\/tasks/);
    });

    test("should navigate to calendar/events page", async ({ page }) => {
      await page.goto("/dashboard");

      await page.click('a[href*="calendar"]').catch(() =>
        page.click('a[href*="events"]')
      );
      await expect(page).toHaveURL(/\/(calendar|events)/);
    });

    test("should navigate to documents page", async ({ page }) => {
      await page.goto("/dashboard");

      await page.click('a[href*="documents"]');
      await expect(page).toHaveURL(/\/documents/);
    });

    test("should navigate to maintenance page", async ({ page }) => {
      await page.goto("/dashboard");

      await page.click('a[href*="maintenance"]');
      await expect(page).toHaveURL(/\/maintenance/);
    });

    test("should navigate to profile page", async ({ page }) => {
      await page.goto("/dashboard");

      await page.click('a[href*="profile"]');
      await expect(page).toHaveURL(/\/profile/);
    });

    test("should navigate to settings page", async ({ page }) => {
      await page.goto("/dashboard");

      await page.click('a[href*="settings"]');
      await expect(page).toHaveURL(/\/settings/);
    });
  });

  test.describe("Logout", () => {
    test("should logout successfully", async ({ page }) => {
      await page.goto("/dashboard");

      // Find and click logout button
      await page.click('button:has-text("Logout")').catch(async () => {
        // Try finding in a dropdown menu
        await page.click('[data-testid="user-menu"]').catch(() => {});
        await page.click('button:has-text("Sign out")').catch(() =>
          page.click('button:has-text("Log out")')
        );
      });

      // Should redirect to login or home
      await expect(page).toHaveURL(/\/(login|$)/);
    });
  });

  test.describe("Auth Routes Redirect", () => {
    test("should redirect from login to dashboard when authenticated", async ({ page }) => {
      await page.goto("/login");

      // Should redirect to dashboard
      await expect(page).toHaveURL(/\/dashboard/);
    });

    test("should redirect from signup to dashboard when authenticated", async ({ page }) => {
      await page.goto("/signup");

      await expect(page).toHaveURL(/\/dashboard/);
    });
  });

  test.describe("Session Persistence", () => {
    test("should maintain session across page reloads", async ({ page }) => {
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/dashboard/);

      // Reload page
      await page.reload();

      // Should still be on dashboard
      await expect(page).toHaveURL(/\/dashboard/);
    });

    test("should maintain session across navigation", async ({ page }) => {
      await page.goto("/dashboard");

      // Navigate away and back
      await page.goto("/dashboard/tasks");
      await page.goto("/dashboard");

      await expect(page).toHaveURL(/\/dashboard/);
    });
  });
});

test.describe("Profile Management", () => {
  test("should display profile information", async ({ page }) => {
    await page.goto("/profile");

    await expect(page.locator("text=Profile").first()).toBeVisible();
  });

  test("should update display name", async ({ page }) => {
    await page.goto("/profile");

    // Find name input and update
    const nameInput = page.locator('input[name="displayName"]').or(
      page.locator('input[placeholder*="name" i]')
    );

    if (await nameInput.isVisible()) {
      await nameInput.fill("Updated Name");

      // Find and click save button
      await page.click('button:has-text("Save")').catch(() =>
        page.click('button:has-text("Update")')
      );

      // Should show success message
      await expect(
        page.locator("text=saved").or(page.locator("text=updated"))
      ).toBeVisible({ timeout: 5000 });
    }
  });
});

test.describe("Settings Page", () => {
  test("should display settings options", async ({ page }) => {
    await page.goto("/settings");

    await expect(page.locator("text=Settings").first()).toBeVisible();
  });

  test("should have notification settings", async ({ page }) => {
    await page.goto("/settings");

    await expect(
      page.locator("text=notification").or(page.locator("text=Notification"))
    ).toBeVisible();
  });
});
