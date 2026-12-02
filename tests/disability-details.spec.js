import path from 'path';
import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { DisabilityDetailsPage } from './pages/DisabilityDetailsPage.js';

test.describe('Disability Details Category', () => {
  test('Positive: should add multiple Disability tiles with different types, percentages, and UDIDs', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Disability Details');
    await allure.story('Add multiple tiles with distinct types and UDIDs');
    await allure.severity('critical');
    await allure.description('Adds two distinct Disability tiles (Blindness and Sickle Cell Disease) with unique percentages, expiry dates, UDIDs, and PDF uploads.');

    const disabilityPage = new DisabilityDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in for Disability multi-tile test...');
      await disabilityPage.loginAndNavigateToProfile();
    });

    // Generate unique percentages, expiry dates, and UDIDs per run to prevent duplicate collision
    const rand1 = Math.floor(10000000 + Math.random() * 89999999);
    const rand2 = Math.floor(10000000 + Math.random() * 89999999);
    const pct1 = String(15 + (rand1 % 30));
    const pct2 = String(50 + (rand2 % 40));
    const m1 = String(1 + (rand1 % 12)).padStart(2, '0');
    const d1 = String(1 + (rand1 % 25)).padStart(2, '0');
    const m2 = String(1 + (rand2 % 12)).padStart(2, '0');
    const d2 = String(1 + (rand2 % 25)).padStart(2, '0');

    const records = [
      {
        disabilityType: 'Blindness',
        percentage: pct1,
        udidNumber: `BL${rand1}`,
        validUpTo: `2027-${m1}-${d1}`,
        documentPath: path.resolve('tests/fixtures/sample-document.pdf'),
      },
      {
        disabilityType: 'Sickle Cell Disease',
        percentage: pct2,
        udidNumber: `SC${rand2}`,
        validUpTo: `2028-${m2}-${d2}`,
        documentPath: path.resolve('tests/fixtures/sample-document.pdf'),
      },
    ];

    await test.step('Add two distinct Disability tiles and verify updated tile count', async () => {
      console.log(`[LOG] Adding 2 Disability tiles (BL${rand1} [${pct1}%], SC${rand2} [${pct2}%])...`);
      const { beforeCount } = await disabilityPage.addMultipleDisabilities(records);
      const afterCount = await disabilityPage.waitForSectionTileCount(
        /Disability Details/i,
        '#section-6',
        beforeCount + 2
      );
      console.log(`[LOG] [Disability Multi-Tile] Tile count increased: ${beforeCount} -> ${afterCount}`);

      expect(afterCount).toBe(beforeCount + 2);
      await expect(page.locator('#section-6')).toContainText(`BL${rand1}`);
      await expect(page.locator('#section-6')).toContainText(`SC${rand2}`);
    });

    await test.step('Sign out cleanly from portal', async () => {
      console.log('[LOG] Signing out after Disability multi-tile test...');
      await disabilityPage.signOut();
    });
  });

  test('Duplicate/Same Data: should handle submitting duplicate Disability UDID number', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Disability Details');
    await allure.story('Duplicate submission handling');
    await allure.severity('normal');
    await allure.description('Saves a Disability tile, resubmits identical data, and verifies duplicate rejection toast keeps modal open and tile count unchanged.');

    const disabilityPage = new DisabilityDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to verify Disability duplicate handling...');
      await disabilityPage.loginAndNavigateToProfile();
    });

    const rand = Math.floor(10000000 + Math.random() * 89999999);
    const sharedUdid = `DP${rand}`;
    const sameDisability = {
      disabilityType: 'Chronic Neurological',
      percentage: String(25 + (rand % 50)),
      udidNumber: sharedUdid,
      validUpTo: `2029-${String(1 + (rand % 12)).padStart(2, '0')}-${String(1 + (rand % 25)).padStart(2, '0')}`,
      documentPath: path.resolve('tests/fixtures/sample-document.pdf'),
    };

    let countAfterFirst = 0;
    await test.step('Save initial Disability record and wait for profile refresh', async () => {
      await disabilityPage.expandSection('#section-6', /Disability Details/i);
      const beforeCount = await disabilityPage.getSectionTileCount(/Disability Details/i, '#section-6');
      console.log(`[LOG] Saving baseline Disability record (${sharedUdid})...`);
      await disabilityPage.addAndSaveDisability(sameDisability);
      countAfterFirst = await disabilityPage.waitForSectionTileCount(
        /Disability Details/i,
        '#section-6',
        beforeCount + 1
      );
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => { });
      console.log(`[LOG] Count after first save: ${countAfterFirst}`);
    });

    await test.step('Resubmit identical Disability record and verify duplicate error toast', async () => {
      console.log('[LOG] Resubmitting identical Disability details...');
      const dialog = await disabilityPage.openAddModal();
      await disabilityPage.fillForm(dialog, sameDisability);
      const outcome = await disabilityPage.submitAndInspectOutcome(dialog);
      const countAfterSecond = await disabilityPage.getSectionTileCount(/Disability Details/i, '#section-6');

      console.log('[LOG] [Disability Duplicate Outcome]:', JSON.stringify({ ...outcome, countAfterFirst, countAfterSecond }));
      expect(outcome.closed).toBe(false);
      expect(countAfterSecond).toBe(countAfterFirst);
      expect(outcome.toastMessages.join(' ')).toMatch(/already exists/i);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await disabilityPage.signOut();
    });
  });

  test('Negative: should show required field errors when submitting empty Disability form', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Disability Details');
    await allure.story('Negative validation - empty required fields');
    await allure.severity('normal');
    await allure.description('Submits a blank Add Disability modal and verifies required field errors keep the modal open.');

    const disabilityPage = new DisabilityDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test empty Disability form validation...');
      await disabilityPage.loginAndNavigateToProfile();
    });

    await test.step('Click Save on empty Disability modal and verify required errors', async () => {
      const dialog = await disabilityPage.openAddModal();
      console.log('[LOG] Submitting blank Disability form...');
      const { inlineErrors } = await disabilityPage.submitExpectingFailure(dialog, [
        /This field is required/i,
      ]);
      console.log('[LOG] [Disability Empty Errors]:', inlineErrors);
      expect(inlineErrors.length).toBeGreaterThanOrEqual(4);
      await disabilityPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await disabilityPage.signOut();
    });
  });

  test('Negative: should reject percentage above 100 and non-PDF file upload', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Disability Details');
    await allure.story('Negative validation - percentage > 100 & non-PDF upload');
    await allure.severity('normal');
    await allure.description('Submits 150% disability and a PNG image upload, verifying range and PDF-only validation errors.');

    const disabilityPage = new DisabilityDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test Disability percentage > 100 and non-PDF rejection...');
      await disabilityPage.loginAndNavigateToProfile();
    });

    await test.step('Fill 150% and attach PNG file, then verify validation errors', async () => {
      const dialog = await disabilityPage.openAddModal();
      console.log('[LOG] Entering percentage "150" and uploading sample-image.png...');
      await disabilityPage.fillForm(dialog, {
        disabilityType: 'Blindness',
        percentage: '150',
        udidNumber: 'NEG123456',
        validUpTo: '2026-12-31',
        documentPath: path.resolve('tests/fixtures/sample-image.png'),
      });

      const { inlineErrors } = await disabilityPage.submitExpectingFailure(dialog, [
        /Percentage cannot be more than 100/i,
        /Only PDF files are allowed/i,
      ]);
      console.log('[LOG] [Disability Invalid Percentage/File Errors]:', inlineErrors);
      await disabilityPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await disabilityPage.signOut();
    });
  });
});
