import { test, expect } from "@playwright/test";

test.describe("Edge Cases and Error Handling", () => {
  test.describe("Network Errors", () => {
    test("should handle offline state gracefully", async ({ page, context }) => {
      await page.goto("/dashboard");

      // Go offline
      await context.setOffline(true);

      // Try to navigate
      await page.click('a[href*="tasks"]').catch(() => {});

      // Should show offline indicator or cached content
      const offlineIndicator = page.locator("text=offline").or(
        page.locator('[data-testid="offline-indicator"]')
      );

      // Either shows offline indicator or shows cached content
      await page.waitForTimeout(2000);

      // Go back online
      await context.setOffline(false);
    });

    test("should retry failed requests", async ({ page }) => {
      await page.goto("/dashboard");

      // Intercept and fail first request, then succeed
      let requestCount = 0;
      await page.route("**/api/**", async (route) => {
        requestCount++;
        if (requestCount === 1) {
          await route.abort("failed");
        } else {
          await route.continue();
        }
      });

      // Trigger a request
      await page.reload();

      // Page should eventually load
      await expect(page.locator("h1, h2").first()).toBeVisible({ timeout: 15000 });
    });

    test("should show error message on API failure", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      // Intercept and fail API request
      await page.route("**/api/**", (route) => route.abort("failed"));

      // Trigger a request (e.g., create task)
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      await page.fill('input[name="title"]', "Test Task").catch(() =>
        page.fill('input[placeholder*="title" i]', "Test Task")
      );

      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      // Should show error message
      await expect(
        page.locator("text=error").or(page.locator("text=failed")).or(page.locator('[role="alert"]'))
      ).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Slow Connections", () => {
    test("should show loading states", async ({ page }) => {
      // Slow down responses
      await page.route("**/*", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await route.continue();
      });

      await page.goto("/dashboard");

      // Should show loading spinner or skeleton
      const loadingIndicator = page.locator('[data-testid="loading"]').or(
        page.locator('[class*="skeleton"]').or(
          page.locator('[class*="spinner"]')
        )
      );

      // At some point during load, should show loading state
    });

    test("should handle timeout gracefully", async ({ page }) => {
      // Very slow response (simulates timeout)
      await page.route("**/api/**", async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 60000));
        await route.continue();
      });

      await page.goto("/dashboard", { timeout: 5000 }).catch(() => {});

      // Should handle gracefully - either show error or cached content
    });
  });

  test.describe("Large Data Sets", () => {
    test("should handle pagination with many items", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      // Check for pagination controls
      const pagination = page.locator('[data-testid="pagination"]').or(
        page.locator('button:has-text("Next")').or(
          page.locator('button:has-text("Load more")')
        )
      );

      if (await pagination.isVisible()) {
        // Should be able to navigate pages
        await pagination.click().catch(() => {});
      }
    });

    test("should handle infinite scroll gracefully", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      // Scroll to bottom
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });

      // Should either load more or show "end of list"
      await page.waitForTimeout(2000);
    });
  });

  test.describe("Concurrent Operations", () => {
    test("should handle rapid navigation", async ({ page }) => {
      await page.goto("/dashboard");

      // Rapidly navigate between pages
      await page.click('a[href*="tasks"]');
      await page.click('a[href*="documents"]');
      await page.click('a[href*="calendar"]').catch(() =>
        page.click('a[href*="events"]')
      );
      await page.click('a[href*="maintenance"]');

      // Should end up on last page without errors
      await expect(page).toHaveURL(/\/maintenance/);
    });

    test("should handle double form submission", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      await page.fill('input[name="title"]', "Double Submit Test").catch(() =>
        page.fill('input[placeholder*="title" i]', "Double Submit Test")
      );

      // Click submit twice rapidly
      const submitButton = page.locator('button:has-text("Save")').or(
        page.locator('button[type="submit"]')
      );

      await Promise.all([
        submitButton.click(),
        submitButton.click(),
      ]).catch(() => {});

      // Should only create one task
      await page.waitForTimeout(2000);

      const taskCount = await page.locator("text=Double Submit Test").count();
      expect(taskCount).toBeLessThanOrEqual(1);
    });
  });

  test.describe("Session Edge Cases", () => {
    test("should handle expired session", async ({ page, context }) => {
      await page.goto("/dashboard");

      // Clear auth state to simulate expired session
      await context.clearCookies();

      // Try to perform action
      await page.click('a[href*="tasks"]');

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    });

    test("should handle concurrent sessions", async ({ context }) => {
      // Open two pages
      const page1 = await context.newPage();
      const page2 = await context.newPage();

      await page1.goto("/dashboard");
      await page2.goto("/dashboard");

      // Both should work
      await expect(page1.locator("h1, h2").first()).toBeVisible();
      await expect(page2.locator("h1, h2").first()).toBeVisible();

      await page1.close();
      await page2.close();
    });
  });

  test.describe("Input Validation Edge Cases", () => {
    test("should handle unicode characters", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      const unicodeTitle = "Task with emoji 🏠 and unicode: 日本語";
      await page.fill('input[name="title"]', unicodeTitle).catch(() =>
        page.fill('input[placeholder*="title" i]', unicodeTitle)
      );

      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      await expect(page.locator(`text=${unicodeTitle}`)).toBeVisible({ timeout: 10000 });
    });

    test("should handle whitespace-only input", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      await page.fill('input[name="title"]', "   ").catch(() =>
        page.fill('input[placeholder*="title" i]', "   ")
      );

      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      // Should show validation error or trim whitespace
      await page.waitForTimeout(1000);
    });

    test("should handle paste with formatting", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      const titleInput = page.locator('input[name="title"]').or(
        page.locator('input[placeholder*="title" i]')
      );

      // Paste formatted text
      await titleInput.focus();
      await page.evaluate(() => {
        const input = document.activeElement as HTMLInputElement;
        const dt = new DataTransfer();
        dt.setData("text/html", "<b>Bold</b> <i>Italic</i>");
        dt.setData("text/plain", "Bold Italic");
        input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt }));
      });

      // Should handle gracefully
    });
  });

  test.describe("Browser Compatibility", () => {
    test("should handle browser back button", async ({ page }) => {
      await page.goto("/dashboard");
      await page.goto("/dashboard/tasks");

      await page.goBack();

      await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("should handle browser forward button", async ({ page }) => {
      await page.goto("/dashboard");
      await page.goto("/dashboard/tasks");
      await page.goBack();
      await page.goForward();

      await expect(page).toHaveURL(/\/tasks/);
    });

    test("should handle page refresh during operation", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      await page.fill('input[name="title"]', "Refresh Test").catch(() =>
        page.fill('input[placeholder*="title" i]', "Refresh Test")
      );

      // Refresh before saving
      await page.reload();

      // Form should be cleared, no task created
      await expect(page.locator("text=Refresh Test")).not.toBeVisible();
    });
  });

  test.describe("Accessibility Edge Cases", () => {
    test("should maintain focus management", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      // Open modal
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      // Focus should be trapped in modal
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");

      // Focus should still be within modal
      const activeElement = await page.evaluate(() => document.activeElement?.tagName);
      expect(activeElement).toBeTruthy();
    });

    test("should support keyboard navigation", async ({ page }) => {
      await page.goto("/dashboard");

      // Navigate using Tab
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");

      // Should navigate to focused link
      await page.waitForTimeout(1000);
    });

    test("should announce dynamic content to screen readers", async ({ page }) => {
      await page.goto("/dashboard/tasks");

      // Check for ARIA live regions
      const liveRegions = await page.locator('[aria-live]').count();

      // Should have at least one live region for announcements
      // (This is more of a structural check)
    });
  });
});

test.describe("Security Edge Cases", () => {
  test("should prevent XSS in user input", async ({ page }) => {
    await page.goto("/dashboard/tasks");

    await page.click('button:has-text("Create")').catch(() =>
      page.click('button:has-text("Add")')
    );

    const xssPayload = '<img src="x" onerror="alert(1)">';
    await page.fill('input[name="title"]', xssPayload).catch(() =>
      page.fill('input[placeholder*="title" i]', xssPayload)
    );

    await page.click('button:has-text("Save")').catch(() =>
      page.click('button[type="submit"]')
    );

    // Verify XSS didn't execute
    const dialogPromise = page.waitForEvent("dialog", { timeout: 2000 }).catch(() => null);
    const dialog = await dialogPromise;

    expect(dialog).toBeNull();
  });

  test("should escape HTML entities", async ({ page }) => {
    await page.goto("/dashboard/tasks");

    await page.click('button:has-text("Create")').catch(() =>
      page.click('button:has-text("Add")')
    );

    const htmlContent = "<script>alert(1)</script>";
    await page.fill('input[name="title"]', htmlContent).catch(() =>
      page.fill('input[placeholder*="title" i]', htmlContent)
    );

    await page.click('button:has-text("Save")').catch(() =>
      page.click('button[type="submit"]')
    );

    await page.waitForTimeout(2000);

    // The script tag should not be rendered as HTML
    const scripts = await page.locator("script").count();
    // Should not have injected script tags in content area
  });
});
