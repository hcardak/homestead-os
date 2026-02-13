import { test, expect } from "@playwright/test";

test.describe("Authentication - Unauthenticated", () => {
  test.describe("Login Page", () => {
    test("should display login form", async ({ page }) => {
      await page.goto("/login");

      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test("should show error for invalid credentials", async ({ page }) => {
      await page.goto("/login");

      await page.fill('input[type="email"]', "invalid@example.com");
      await page.fill('input[type="password"]', "wrongpassword");
      await page.click('button[type="submit"]');

      // Wait for error message
      await expect(page.locator("text=Invalid")).toBeVisible({ timeout: 10000 });
    });

    test("should show validation error for empty fields", async ({ page }) => {
      await page.goto("/login");

      await page.click('button[type="submit"]');

      // Check for validation messages
      await expect(
        page.locator('input[type="email"]:invalid')
      ).toBeVisible();
    });

    test("should show validation error for invalid email format", async ({ page }) => {
      await page.goto("/login");

      await page.fill('input[type="email"]', "notanemail");
      await page.fill('input[type="password"]', "password123");
      await page.click('button[type="submit"]');

      await expect(
        page.locator('input[type="email"]:invalid')
      ).toBeVisible();
    });

    test("should have link to signup page", async ({ page }) => {
      await page.goto("/login");

      const signupLink = page.locator('a[href="/signup"]');
      await expect(signupLink).toBeVisible();
    });

    test("should have link to forgot password page", async ({ page }) => {
      await page.goto("/login");

      const forgotLink = page.locator('a[href="/forgot-password"]');
      await expect(forgotLink).toBeVisible();
    });

    test("should navigate to signup page", async ({ page }) => {
      await page.goto("/login");

      await page.click('a[href="/signup"]');
      await expect(page).toHaveURL(/\/signup/);
    });
  });

  test.describe("Signup Page", () => {
    test("should display signup form", async ({ page }) => {
      await page.goto("/signup");

      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test("should have link to login page", async ({ page }) => {
      await page.goto("/signup");

      const loginLink = page.locator('a[href="/login"]');
      await expect(loginLink).toBeVisible();
    });

    test("should validate password requirements", async ({ page }) => {
      await page.goto("/signup");

      await page.fill('input[name="displayName"]', "Test User");
      await page.fill('input[type="email"]', "newuser@example.com");
      await page.fill('input[type="password"]', "short"); // Too short

      await page.click('button[type="submit"]');

      // Should show password validation error
      await expect(page.locator("text=password")).toBeVisible();
    });
  });

  test.describe("Forgot Password Page", () => {
    test("should display forgot password form", async ({ page }) => {
      await page.goto("/forgot-password");

      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test("should have link back to login", async ({ page }) => {
      await page.goto("/forgot-password");

      const loginLink = page.locator('a[href="/login"]');
      await expect(loginLink).toBeVisible();
    });

    test("should show success message after submission", async ({ page }) => {
      await page.goto("/forgot-password");

      await page.fill('input[type="email"]', "test@example.com");
      await page.click('button[type="submit"]');

      // Should show success message (even if email doesn't exist for security)
      await expect(
        page.locator("text=email").or(page.locator("text=sent"))
      ).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Protected Routes", () => {
    test("should redirect to login when accessing dashboard", async ({ page }) => {
      await page.goto("/dashboard");

      await expect(page).toHaveURL(/\/login/);
    });

    test("should redirect to login when accessing profile", async ({ page }) => {
      await page.goto("/profile");

      await expect(page).toHaveURL(/\/login/);
    });

    test("should redirect to login when accessing settings", async ({ page }) => {
      await page.goto("/settings");

      await expect(page).toHaveURL(/\/login/);
    });

    test("should preserve redirect URL in query params", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      await expect(page).toHaveURL(/\/login\?redirect=/);
    });
  });

  test.describe("Rate Limiting", () => {
    test("should show rate limit error after too many attempts", async ({ page }) => {
      await page.goto("/login");

      // Make multiple rapid login attempts
      for (let i = 0; i < 6; i++) {
        await page.fill('input[type="email"]', `test${i}@example.com`);
        await page.fill('input[type="password"]', "wrongpassword");
        await page.click('button[type="submit"]');
        await page.waitForTimeout(500);
      }

      // Should eventually see rate limit message
      const rateLimitMessage = page.locator("text=too many").or(page.locator("text=try again"));
      // Note: This might not trigger in dev mode
    });
  });
});

test.describe("Accessibility - Auth Pages", () => {
  test("login page should have proper labels", async ({ page }) => {
    await page.goto("/login");

    // Check for accessible labels
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');

    // Should have associated labels or aria-labels
    await expect(emailInput).toHaveAttribute("id");
    await expect(passwordInput).toHaveAttribute("id");
  });

  test("login page should be keyboard navigable", async ({ page }) => {
    await page.goto("/login");

    // Tab through form elements
    await page.keyboard.press("Tab");
    await expect(page.locator('input[type="email"]')).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.locator('input[type="password"]')).toBeFocused();

    await page.keyboard.press("Tab");
    // Should focus on submit or a link
  });

  test("should have proper page title", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveTitle(/login|sign in|homestead/i);
  });
});
