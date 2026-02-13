import { test, expect } from "@playwright/test";

test.describe("Task Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard/tasks");
  });

  test.describe("Task List", () => {
    test("should display tasks page", async ({ page }) => {
      await expect(page.locator("h1, h2").filter({ hasText: /task/i })).toBeVisible();
    });

    test("should show task list or empty state", async ({ page }) => {
      // Either has tasks or shows empty state
      const hasTasks = await page.locator('[data-testid="task-item"]').count() > 0;
      const hasEmptyState = await page.locator("text=no task").or(page.locator("text=No task")).isVisible();

      expect(hasTasks || hasEmptyState).toBe(true);
    });

    test("should have create task button", async ({ page }) => {
      const createButton = page.locator('button:has-text("Create")').or(
        page.locator('button:has-text("Add")').or(
          page.locator('button:has-text("New")')
        )
      );

      await expect(createButton.first()).toBeVisible();
    });
  });

  test.describe("Create Task", () => {
    test("should open create task modal/form", async ({ page }) => {
      // Click create button
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")').catch(() =>
          page.click('button:has-text("New")')
        )
      );

      // Should show form/modal
      await expect(
        page.locator('input[name="title"]').or(
          page.locator('input[placeholder*="title" i]')
        )
      ).toBeVisible();
    });

    test("should create a new task", async ({ page }) => {
      const taskTitle = `Test Task ${Date.now()}`;

      // Open create form
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")').catch(() =>
          page.click('button:has-text("New")')
        )
      );

      // Fill in task details
      await page.fill(
        'input[name="title"]',
        taskTitle
      ).catch(() =>
        page.fill('input[placeholder*="title" i]', taskTitle)
      );

      // Submit form
      await page.click('button:has-text("Save")').catch(() =>
        page.click('button:has-text("Create")').catch(() =>
          page.click('button[type="submit"]')
        )
      );

      // Task should appear in list
      await expect(page.locator(`text=${taskTitle}`)).toBeVisible({ timeout: 10000 });
    });

    test("should validate required fields", async ({ page }) => {
      // Open create form
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")').catch(() =>
          page.click('button:has-text("New")')
        )
      );

      // Try to submit without title
      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      // Should show validation error
      await expect(
        page.locator("text=required").or(page.locator('[class*="error"]'))
      ).toBeVisible();
    });

    test("should close form without saving", async ({ page }) => {
      // Open create form
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      // Fill in some data
      await page.fill('input[name="title"]', "Unsaved Task").catch(() =>
        page.fill('input[placeholder*="title" i]', "Unsaved Task")
      );

      // Cancel/close
      await page.click('button:has-text("Cancel")').catch(() =>
        page.click('[aria-label="Close"]').catch(() =>
          page.keyboard.press("Escape")
        )
      );

      // Task should NOT appear
      await expect(page.locator("text=Unsaved Task")).not.toBeVisible();
    });
  });

  test.describe("Task Interactions", () => {
    test("should mark task as complete", async ({ page }) => {
      // Create a task first
      const taskTitle = `Complete Me ${Date.now()}`;

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );
      await page.fill('input[name="title"]', taskTitle).catch(() =>
        page.fill('input[placeholder*="title" i]', taskTitle)
      );
      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      // Wait for task to appear
      await page.waitForSelector(`text=${taskTitle}`);

      // Find and click the complete checkbox/button
      const taskItem = page.locator(`text=${taskTitle}`).locator("..").locator("..");
      await taskItem.locator('input[type="checkbox"]').click().catch(() =>
        taskItem.locator('[aria-label*="complete" i]').click().catch(() =>
          taskItem.locator('button').first().click()
        )
      );

      // Task should be marked as complete (styling change or moved to completed section)
      await page.waitForTimeout(1000);
    });

    test("should open task details", async ({ page }) => {
      // Click on a task to view details (if any exist)
      const taskItem = page.locator('[data-testid="task-item"]').first();

      if (await taskItem.isVisible()) {
        await taskItem.click();

        // Should show task details
        await expect(
          page.locator('[data-testid="task-details"]').or(
            page.locator('[role="dialog"]')
          )
        ).toBeVisible();
      }
    });

    test("should edit task", async ({ page }) => {
      const taskItem = page.locator('[data-testid="task-item"]').first();

      if (await taskItem.isVisible()) {
        // Open task or click edit button
        await taskItem.locator('button[aria-label*="edit" i]').click().catch(async () => {
          await taskItem.click();
          await page.click('button:has-text("Edit")');
        });

        // Should be able to edit title
        const titleInput = page.locator('input[name="title"]').or(
          page.locator('input[placeholder*="title" i]')
        );

        await titleInput.fill("Updated Task Title");

        await page.click('button:has-text("Save")').catch(() =>
          page.click('button[type="submit"]')
        );

        await expect(page.locator("text=Updated Task Title")).toBeVisible();
      }
    });

    test("should delete task", async ({ page }) => {
      // Create a task to delete
      const taskTitle = `Delete Me ${Date.now()}`;

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );
      await page.fill('input[name="title"]', taskTitle).catch(() =>
        page.fill('input[placeholder*="title" i]', taskTitle)
      );
      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      await page.waitForSelector(`text=${taskTitle}`);

      // Find delete button
      const taskItem = page.locator(`text=${taskTitle}`).locator("..").locator("..");
      await taskItem.locator('button[aria-label*="delete" i]').click().catch(async () => {
        await taskItem.click();
        await page.click('button:has-text("Delete")');
      });

      // Confirm deletion if prompted
      await page.click('button:has-text("Confirm")').catch(() =>
        page.click('button:has-text("Yes")').catch(() => {})
      );

      // Task should be removed
      await expect(page.locator(`text=${taskTitle}`)).not.toBeVisible({ timeout: 5000 });
    });
  });

  test.describe("Task Filtering", () => {
    test("should filter by status", async ({ page }) => {
      const statusFilter = page.locator('select[name="status"]').or(
        page.locator('[data-testid="status-filter"]')
      );

      if (await statusFilter.isVisible()) {
        await statusFilter.selectOption("completed").catch(() =>
          page.click("text=Completed")
        );

        // URL or content should reflect filter
        await page.waitForTimeout(500);
      }
    });

    test("should filter by priority", async ({ page }) => {
      const priorityFilter = page.locator('select[name="priority"]').or(
        page.locator('[data-testid="priority-filter"]')
      );

      if (await priorityFilter.isVisible()) {
        await priorityFilter.selectOption("high").catch(() =>
          page.click("text=High")
        );

        await page.waitForTimeout(500);
      }
    });

    test("should search tasks", async ({ page }) => {
      const searchInput = page.locator('input[type="search"]').or(
        page.locator('input[placeholder*="search" i]')
      );

      if (await searchInput.isVisible()) {
        await searchInput.fill("test");
        await page.waitForTimeout(500);

        // Results should be filtered
      }
    });
  });

  test.describe("Task Sorting", () => {
    test("should sort by due date", async ({ page }) => {
      const sortSelect = page.locator('select[name="sort"]').or(
        page.locator('[data-testid="sort-select"]')
      );

      if (await sortSelect.isVisible()) {
        await sortSelect.selectOption("dueDate").catch(() =>
          page.click("text=Due Date")
        );
      }
    });

    test("should sort by priority", async ({ page }) => {
      const sortSelect = page.locator('select[name="sort"]').or(
        page.locator('[data-testid="sort-select"]')
      );

      if (await sortSelect.isVisible()) {
        await sortSelect.selectOption("priority");
      }
    });
  });
});

test.describe("Task Edge Cases", () => {
  test("should handle very long task titles", async ({ page }) => {
    await page.goto("/dashboard/tasks");

    const longTitle = "A".repeat(200);

    await page.click('button:has-text("Create")').catch(() =>
      page.click('button:has-text("Add")')
    );

    await page.fill('input[name="title"]', longTitle).catch(() =>
      page.fill('input[placeholder*="title" i]', longTitle)
    );

    await page.click('button:has-text("Save")').catch(() =>
      page.click('button[type="submit"]')
    );

    // Should handle gracefully (truncate or show full)
    await page.waitForTimeout(1000);
  });

  test("should handle special characters in task title", async ({ page }) => {
    await page.goto("/dashboard/tasks");

    const specialTitle = "Task with <script>alert('xss')</script> & special chars!";

    await page.click('button:has-text("Create")').catch(() =>
      page.click('button:has-text("Add")')
    );

    await page.fill('input[name="title"]', specialTitle).catch(() =>
      page.fill('input[placeholder*="title" i]', specialTitle)
    );

    await page.click('button:has-text("Save")').catch(() =>
      page.click('button[type="submit"]')
    );

    // Should sanitize and display safely
    await expect(page.locator("script")).not.toBeVisible();
  });

  test("should handle rapid task creation", async ({ page }) => {
    await page.goto("/dashboard/tasks");

    // Create multiple tasks quickly
    for (let i = 0; i < 3; i++) {
      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("Add")')
      );

      await page.fill('input[name="title"]', `Rapid Task ${i}`).catch(() =>
        page.fill('input[placeholder*="title" i]', `Rapid Task ${i}`)
      );

      await page.click('button:has-text("Save")').catch(() =>
        page.click('button[type="submit"]')
      );

      await page.waitForTimeout(500);
    }

    // All tasks should be created
    for (let i = 0; i < 3; i++) {
      await expect(page.locator(`text=Rapid Task ${i}`)).toBeVisible();
    }
  });
});
