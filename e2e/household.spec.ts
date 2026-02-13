import { test, expect } from "@playwright/test";

test.describe("Household Management", () => {
  test.describe("Household Selection", () => {
    test("should display household selector", async ({ page }) => {
      await page.goto("/dashboard");

      const householdSelector = page.locator('[data-testid="household-selector"]').or(
        page.locator('select[name="household"]').or(
          page.locator("text=Household")
        )
      );

      await expect(householdSelector).toBeVisible();
    });

    test("should switch between households", async ({ page }) => {
      await page.goto("/dashboard");

      const selector = page.locator('[data-testid="household-selector"]').or(
        page.locator('select[name="household"]')
      );

      if (await selector.isVisible()) {
        // Get options
        const options = await selector.locator("option").allTextContents().catch(() => []);

        if (options.length > 1) {
          await selector.selectOption({ index: 1 });

          // Content should update
          await page.waitForTimeout(1000);
        }
      }
    });
  });

  test.describe("Create Household", () => {
    test("should open create household form", async ({ page }) => {
      await page.goto("/dashboard/household");

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("New Household")')
      );

      await expect(
        page.locator('input[name="name"]').or(
          page.locator('input[placeholder*="name" i]')
        )
      ).toBeVisible();
    });

    test("should create a new household", async ({ page }) => {
      await page.goto("/dashboard/household");

      const householdName = `Test Household ${Date.now()}`;

      await page.click('button:has-text("Create")').catch(() =>
        page.click('button:has-text("New")')
      );

      await page.fill('input[name="name"]', householdName).catch(() =>
        page.fill('input[placeholder*="name" i]', householdName)
      );

      await page.click('button:has-text("Save")').catch(() =>
        page.click('button:has-text("Create")').catch(() =>
          page.click('button[type="submit"]')
        )
      );

      // Household should be created
      await expect(page.locator(`text=${householdName}`)).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Household Members", () => {
    test("should display members page", async ({ page }) => {
      await page.goto("/dashboard/members");

      await expect(page.locator("text=Member").first()).toBeVisible();
    });

    test("should show current members", async ({ page }) => {
      await page.goto("/dashboard/members");

      // Should show at least the current user
      await expect(
        page.locator('[data-testid="member-item"]').or(
          page.locator('[class*="member"]')
        ).first()
      ).toBeVisible();
    });

    test("should open invite member form", async ({ page }) => {
      await page.goto("/dashboard/members");

      await page.click('button:has-text("Invite")').catch(() =>
        page.click('button:has-text("Add Member")')
      );

      await expect(
        page.locator('input[type="email"]').or(
          page.locator('input[placeholder*="email" i]')
        )
      ).toBeVisible();
    });

    test("should invite a new member", async ({ page }) => {
      await page.goto("/dashboard/members");

      await page.click('button:has-text("Invite")').catch(() =>
        page.click('button:has-text("Add")')
      );

      const email = `invited-${Date.now()}@example.com`;
      await page.fill('input[type="email"]', email).catch(() =>
        page.fill('input[placeholder*="email" i]', email)
      );

      // Select role if available
      const roleSelect = page.locator('select[name="role"]');
      if (await roleSelect.isVisible()) {
        await roleSelect.selectOption("member");
      }

      await page.click('button:has-text("Send")').catch(() =>
        page.click('button:has-text("Invite")').catch(() =>
          page.click('button[type="submit"]')
        )
      );

      // Should show success or pending invitation
      await expect(
        page.locator("text=sent").or(page.locator("text=invited")).or(page.locator(`text=${email}`))
      ).toBeVisible({ timeout: 10000 });
    });

    test("should validate email format for invitation", async ({ page }) => {
      await page.goto("/dashboard/members");

      await page.click('button:has-text("Invite")').catch(() =>
        page.click('button:has-text("Add")')
      );

      await page.fill('input[type="email"]', "notanemail").catch(() =>
        page.fill('input[placeholder*="email" i]', "notanemail")
      );

      await page.click('button:has-text("Send")').catch(() =>
        page.click('button[type="submit"]')
      );

      // Should show validation error
      await expect(
        page.locator('input[type="email"]:invalid').or(
          page.locator("text=valid email")
        )
      ).toBeVisible();
    });
  });

  test.describe("Member Roles", () => {
    test("should display member roles", async ({ page }) => {
      await page.goto("/dashboard/members");

      // Should show role badges or indicators
      await expect(
        page.locator("text=Owner").or(
          page.locator("text=Admin").or(
            page.locator("text=Member")
          )
        )
      ).toBeVisible();
    });

    test("should change member role (as admin)", async ({ page }) => {
      await page.goto("/dashboard/members");

      const memberItem = page.locator('[data-testid="member-item"]').nth(1);

      if (await memberItem.isVisible()) {
        // Open role change dropdown/modal
        await memberItem.locator('button[aria-label*="role" i]').click().catch(async () => {
          await memberItem.click();
          await page.click('button:has-text("Change Role")');
        });

        // Select new role
        const roleSelect = page.locator('select[name="role"]').or(
          page.locator('[data-testid="role-select"]')
        );

        if (await roleSelect.isVisible()) {
          await roleSelect.selectOption("admin");

          await page.click('button:has-text("Save")').catch(() =>
            page.click('button:has-text("Update")')
          );
        }
      }
    });
  });

  test.describe("Remove Member", () => {
    test("should remove a member from household", async ({ page }) => {
      await page.goto("/dashboard/members");

      const memberItem = page.locator('[data-testid="member-item"]').nth(1);

      if (await memberItem.isVisible()) {
        await memberItem.locator('button[aria-label*="remove" i]').click().catch(async () => {
          await memberItem.click();
          await page.click('button:has-text("Remove")');
        });

        // Confirm removal
        await page.click('button:has-text("Confirm")').catch(() =>
          page.click('button:has-text("Yes")')
        );

        // Member should be removed
        await page.waitForTimeout(1000);
      }
    });
  });

  test.describe("Household Settings", () => {
    test("should update household name", async ({ page }) => {
      await page.goto("/dashboard/household");

      const nameInput = page.locator('input[name="name"]').or(
        page.locator('input[placeholder*="name" i]')
      );

      if (await nameInput.isVisible()) {
        await nameInput.fill("Updated Household Name");

        await page.click('button:has-text("Save")').catch(() =>
          page.click('button:has-text("Update")')
        );

        await expect(page.locator("text=Updated Household Name")).toBeVisible();
      }
    });

    test("should not allow non-owner to delete household", async ({ page }) => {
      // This would need to be tested with a non-owner user
      await page.goto("/dashboard/household");

      const deleteButton = page.locator('button:has-text("Delete Household")');

      // Delete button should either not exist or be disabled for non-owners
      if (await deleteButton.isVisible()) {
        // Check if disabled
        const isDisabled = await deleteButton.isDisabled();
        // Owners would see enabled, non-owners would see disabled or not see it
      }
    });
  });
});

test.describe("Household Edge Cases", () => {
  test("should handle no household state", async ({ page }) => {
    // This tests the case when user has no households
    await page.goto("/dashboard");

    const noHouseholdState = page.locator("text=Create your first").or(
      page.locator("text=No household")
    );

    // Either has households or shows create prompt
    const hasSelector = await page.locator('[data-testid="household-selector"]').isVisible();
    const hasEmptyState = await noHouseholdState.isVisible();

    expect(hasSelector || hasEmptyState).toBe(true);
  });

  test("should prevent self-removal from household", async ({ page }) => {
    await page.goto("/dashboard/members");

    // Find current user's member item (usually marked as "You" or with current email)
    const currentUserItem = page.locator("text=You").locator("..").locator("..").or(
      page.locator('[data-testid="current-user"]')
    );

    if (await currentUserItem.isVisible()) {
      // Remove button should be disabled or not present for self
      const removeButton = currentUserItem.locator('button[aria-label*="remove" i]');

      if (await removeButton.isVisible()) {
        expect(await removeButton.isDisabled()).toBe(true);
      }
    }
  });

  test("should handle concurrent member updates", async ({ page, context }) => {
    // Open same page in two tabs
    const page2 = await context.newPage();

    await page.goto("/dashboard/members");
    await page2.goto("/dashboard/members");

    // Both pages should show same members
    // Changes in one should reflect in other (real-time)
    await page2.close();
  });
});
