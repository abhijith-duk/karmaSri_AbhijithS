import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import {
  generateRandomPhone,
  generateRandomOrderNo,
  computeOrderDateNearStartDate,
  selectDropdownIfEmpty,
  fillInputIfEmpty,
} from './helpers/utils.js';

test.describe('KARMASRI Service Details Tile Batch Update', () => {
  // Allow ample time for processing all tiles (up to 32+ tiles, 20 minutes)
  test.setTimeout(1200000);

  test('should skip Saved tiles, edit only Not Saved tiles, preserve existing field data, set order date near start date, and update empty fields', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Service Details');
    await allure.story('Batch update Not Saved tiles while preserving saved/locked data');
    await allure.severity('critical');
    await allure.description('Iterates through all Service Details tiles, skips Saved tiles, populates missing fields while keeping existing/locked values, sets Order Date near Start Date, and signs out.');
    const email = process.env.LOGIN_EMAIL || 'abhijith.s+103@duk.ac.in';
    const password = process.env.LOGIN_PASSWORD || 'Test@123';
    const baseUrl = process.env.BASE_URL || 'https://qaaas.cdipd.in';

    console.log(`[Step 1] Navigating to login page: ${baseUrl}/login/`);
    await page.goto(`${baseUrl}/login/`);
    await page.waitForLoadState('domcontentloaded');

    // Fill Credentials
    console.log(`[Step 2] Signing in as ${email}...`);
    const emailInput = page.getByRole('textbox', { name: 'Email address' });
    await emailInput.click();
    await emailInput.fill(email);

    const passwordInput = page.getByRole('textbox', { name: 'Password' });
    await passwordInput.click();
    await passwordInput.fill(password);

    // Short wait for reCAPTCHA background initialization
    await page.waitForTimeout(1000);

    const signInBtn = page.getByRole('button', { name: 'Sign in' });
    await signInBtn.click();

    // Wait for login redirect away from /login/
    console.log('[Step 3] Waiting for login redirect...');
    await page.waitForURL((url) => !url.pathname.includes('/login/'), { timeout: 25000 });
    console.log(`  Logged in! Current URL: ${page.url()}`);

    // Navigate to Profile (handles "Your Profile" link, "View Profile" button, or direct navigation)
    if (!page.url().includes('/er-profile/')) {
      console.log('  Navigating to Profile...');
      const profileLinkOrBtn = page.getByRole('link', { name: /Your Profile/i })
        .or(page.getByRole('button', { name: /(View|Your) Profile/i }))
        .or(page.locator('a[href*="er-profile"]'));

      try {
        await profileLinkOrBtn.first().click({ timeout: 8000 });
        await page.waitForURL(/.*er-profile.*/, { timeout: 10000 });
      } catch (_) {
        console.log('  Profile click did not navigate, opening /er-profile/ directly...');
        await page.goto(`${baseUrl}/er-profile/`, { waitUntil: 'domcontentloaded' });
      }
    }
    await page.waitForLoadState('domcontentloaded');
    console.log(`  Profile URL: ${page.url()}`);

    // Open Service Details accordion (matches "Service Details X of Y", "Service Details Complete", or any "Service Details" button)
    console.log('[Step 4] Opening Service Details section...');
    const accordionBtn = page.getByRole('button', { name: /Service Details/i }).first();
    await accordionBtn.waitFor({ state: 'visible', timeout: 20000 });
    await accordionBtn.scrollIntoViewIfNeeded();

    const accordionContent = page.locator('#accordion-content-2, [id^="accordion-content-"]').first();
    const isExpanded = await accordionBtn.getAttribute('aria-expanded');
    if (isExpanded !== 'true' || !(await accordionContent.isVisible())) {
      await accordionBtn.click();
      await accordionContent.waitFor({ state: 'visible', timeout: 10000 });
    }

    // Locate all edit buttons for Service Details tiles
    const tileEditButtons = page.locator('#accordion-content-2 button.text-indigo-600, [id^="accordion-content-"] button.text-indigo-600');
    await tileEditButtons.first().waitFor({ state: 'visible', timeout: 15000 });

    const totalTiles = await tileEditButtons.count();
    console.log(`\n======================================================`);
    console.log(`[Step 5] Discovered ${totalTiles} service details tiles in profile`);
    console.log(`======================================================\n`);

    expect(totalTiles).toBeGreaterThan(0);

    // Optional environment variable to limit updates (defaults to all tiles)
    const maxUpdatesAllowed = process.env.MAX_TILES
      ? parseInt(process.env.MAX_TILES, 10)
      : Infinity;

    let skippedSavedCount = 0;
    let successCount = 0;
    let failureCount = 0;
    const failedTiles = [];

    for (let i = 0; i < totalTiles; i++) {
      if (successCount >= maxUpdatesAllowed) {
        console.log(`\n[Info] Reached MAX_TILES limit (${maxUpdatesAllowed}). Stopping tile updates.`);
        break;
      }

      const tileNumber = i + 1;

      // Check current tile status: "Not Saved" vs "Saved"
      const statusInfo = await page.evaluate((idx) => {
        const btns = Array.from(document.querySelectorAll('#accordion-content-2 button.text-indigo-600, [id^="accordion-content-"] button.text-indigo-600'));
        const btn = btns[idx];
        if (!btn) return null;
        let card = btn.closest('div.relative') || btn.parentElement;
        while (card && !card.className.includes('rounded') && !card.id.startsWith('accordion-content')) {
          card = card.parentElement;
        }
        const text = card ? card.textContent : '';
        const isNotSaved = text.includes('Not Saved');
        const isSaved = text.includes('Saved') && !isNotSaved;
        return { isNotSaved, isSaved };
      }, i);

      // CONSTRAINT 1: Only "Not Saved" tiles should be selected to edit; "Saved" tiles are skipped!
      if (!statusInfo || !statusInfo.isNotSaved) {
        skippedSavedCount++;
        console.log(`[Tile ${tileNumber}/${totalTiles}] Status: Saved. Skipping edit.`);
        continue;
      }

      console.log(`\n>>> [Tile ${tileNumber}/${totalTiles}] Status: NOT SAVED -> Opening tile to edit...`);

      try {
        const editBtn = tileEditButtons.nth(i);
        await editBtn.scrollIntoViewIfNeeded();
        await editBtn.click();

        // Wait for edit modal to be visible
        const phoneInput = page.locator('#phone_no');
        await phoneInput.waitFor({ state: 'visible', timeout: 12000 });

        // CONSTRAINT 2: If any field already has a value, keep that existing value!
        // Only empty / unselected fields will be populated.

        // 1. Ministry/Department (Civil Aviation or fallback)
        await selectDropdownIfEmpty(page, 'ministry_id', 'Civil Aviation', 'Ministry/Department');

        // 2. Office (Additional Director General or fallback)
        await selectDropdownIfEmpty(page, 'agency_id', 'Additional Director General', 'Office');

        // 3. Grade (CS Grade or fallback)
        await selectDropdownIfEmpty(page, 'grade_id', 'CS Grade', 'Grade');

        // 4. Level (Level 14 or fallback)
        await selectDropdownIfEmpty(page, 'level_id', 'Level 14', 'Level');

        // 5. Posting Type (newPoType or fallback)
        await selectDropdownIfEmpty(page, 'posting_type_id', 'newPoType', 'Posting Type');

        // 6. Phone number (Keep if 10 digits, else fill random 10-digit number)
        await fillInputIfEmpty(
          page,
          '#phone_no',
          generateRandomPhone(),
          'Phone Number',
          (val) => /^\d{10}$/.test(val)
        );

        // 7. Order date: Keep disabled/existing valid in-range date; otherwise compute a date near Start Date within [min, max]
        const orderDateInput = page.locator('#order_date');
        if (await orderDateInput.isVisible()) {
          const dateMeta = await page.evaluate(() => {
            const orderEl = document.querySelector('#order_date');
            const startEl =
              document.querySelector('#start_date') ||
              document.querySelector('input[name="start_date"]') ||
              Array.from(document.querySelectorAll('input[type="date"]')).find((el) => {
                const containerText = el.closest('div')?.parentElement?.innerText || el.closest('div')?.innerText || '';
                return /start\s*date/i.test(containerText);
              });
            return {
              disabled: orderEl ? orderEl.disabled : false,
              orderValue: orderEl ? (orderEl.value || '').trim() : '',
              minDate: orderEl ? (orderEl.getAttribute('min') || '').trim() : '',
              maxDate: orderEl ? (orderEl.getAttribute('max') || '').trim() : '',
              startValue: startEl ? (startEl.value || '').trim() : '',
            };
          });

          const isWithinBounds =
            Boolean(dateMeta.orderValue) &&
            (!dateMeta.minDate || dateMeta.orderValue >= dateMeta.minDate) &&
            (!dateMeta.maxDate || dateMeta.orderValue <= dateMeta.maxDate);

          if (dateMeta.disabled) {
            console.log(`  [Order Date] Field is disabled/locked, keeping existing value: "${dateMeta.orderValue}"`);
          } else if (isWithinBounds) {
            console.log(`  [Order Date] Keeping existing valid value: "${dateMeta.orderValue}"`);
          } else {
            const computedOrderDate = computeOrderDateNearStartDate({
              startValue: dateMeta.startValue,
              minDate: dateMeta.minDate,
              maxDate: dateMeta.maxDate,
            });
            await orderDateInput.fill(computedOrderDate);
            console.log(
              `  [Order Date] Set near Start Date ("${dateMeta.startValue || 'N/A'}") -> ${computedOrderDate} (bounds: ${dateMeta.minDate || 'none'} .. ${dateMeta.maxDate || 'none'})`
            );
          }
        }

        // 8. Other details (Keep if present, else fill sample text)
        await fillInputIfEmpty(
          page,
          '#other_details',
          'test sample test',
          'Other Details'
        );

        // 9. Order number (Keep if present, else fill random alphanumeric string)
        await fillInputIfEmpty(
          page,
          '#order_no',
          generateRandomOrderNo(),
          'Order Number'
        );

        // 10. Click Update
        const updateBtn = page.getByRole('button', { name: 'Update', exact: true });
        await updateBtn.click();

        // 11. Wait for modal to close
        await expect(phoneInput).toBeHidden({ timeout: 15000 });
        await page.waitForTimeout(500);

        successCount++;
        console.log(`✓ [Tile ${tileNumber}/${totalTiles}] Successfully updated and saved!\n`);
      } catch (err) {
        failureCount++;
        failedTiles.push(tileNumber);
        console.error(`✗ [Tile ${tileNumber}/${totalTiles}] Failed to update:`, err.message);

        // Modal recovery: close modal if still open
        try {
          const cancelBtn = page.getByRole('button', { name: /Cancel|Close/i }).first();
          if (await cancelBtn.isVisible()) {
            await cancelBtn.click();
            await page.waitForTimeout(1000);
          }
        } catch (_) { }
      }
    }

    console.log(`\n======================================================`);
    console.log(`BATCH PROCESSING SUMMARY:`);
    console.log(`Total tiles in profile:          ${totalTiles}`);
    console.log(`Already "Saved" (Skipped):       ${skippedSavedCount}`);
    console.log(`"Not Saved" Successfully Updated: ${successCount}`);
    console.log(`Failures:                        ${failureCount}`);
    if (failedTiles.length > 0) {
      console.log(`Failed tile numbers:             ${failedTiles.join(', ')}`);
    }
    console.log(`======================================================\n`);

    // Sign out cleanly
    console.log('[Step 6] Signing out...');
    const userMenuBtn = page.locator('button[id^="headlessui-menu-button-"]').or(
      page.getByRole('button', { name: /Mr\.|IAS|profile/i })
    ).first();

    if (await userMenuBtn.isVisible()) {
      await userMenuBtn.click();
      const signOutMenuItem = page.getByRole('menuitem', { name: /Sign out/i });
      await signOutMenuItem.waitFor({ state: 'visible', timeout: 5000 });
      await signOutMenuItem.click();
    } else {
      const sidebarSignOut = page.getByRole('button', { name: /Sign out/i });
      if (await sidebarSignOut.isVisible()) {
        await sidebarSignOut.click();
      }
    }

    // Verify redirection to login page
    await expect(page).toHaveURL(/.*login.*/, { timeout: 15000 });
    console.log('[Step 7] Signed out successfully. Returned to login page.');
  });
});
