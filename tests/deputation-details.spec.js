import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { DeputationDetailsPage } from './pages/DeputationDetailsPage.js';

test.describe('Deputation Details Category', () => {
  test('Positive: should add multiple Deputation tiles with different data', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Deputation Details');
    await allure.story('Add multiple tiles with distinct data');
    await allure.severity('critical');
    await allure.description('Verifies adding two separate Deputation records sequentially with distinct designations, states, phone numbers, and date ranges.');

    const deputationPage = new DeputationDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging into portal and navigating to /er-profile/...');
      await deputationPage.loginAndNavigateToProfile();
    });

    // Generate distinct non-overlapping dates and phone suffixes so repeated runs never collide
    const ts = Date.now().toString().slice(-4);
    const m1 = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
    const d1 = String(1 + Math.floor(Math.random() * 20)).padStart(2, '0');
    const y1 = 2015 + Math.floor(Math.random() * 3);
    const m2 = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
    const d2 = String(1 + Math.floor(Math.random() * 20)).padStart(2, '0');
    const y2 = 2019 + Math.floor(Math.random() * 3);

    const records = [
      {
        designation: 'Additional Director General',
        phone: `987654${ts}`,
        state: 'Kerala',
        startDate: `${y1}-${m1}-${d1}`,
        endDate: `${y1 + 1}-${m1}-${d1}`,
        tenureType: '2 Years',
        ministry: 'Ayush',
        department: 'Coir Development',
        office: 'Addl.Principal Chief Conservator Of Forests (Ihrd)',
        deputationType: 'Inter Cadre Deputation',
      },
      {
        designation: 'Additional Secretary',
        phone: `876543${ts}`,
        state: 'Andaman And Nicobar Islands',
        startDate: `${y2}-${m2}-${d2}`,
        endDate: `${y2 + 1}-${m2}-${d2}`,
        tenureType: '2 Years',
        ministry: 'Ayush',
        department: 'Coir Development',
        office: 'Addl.Principal Chief Conservator Of Forests (Ihrd)',
        deputationType: 'Inter Cadre Deputation',
      },
    ];

    let beforeCount = 0;
    let afterCount = 0;
    await test.step('Add two distinct Deputation tiles and verify updated count', async () => {
      console.log(`[LOG] Adding 2 Deputation tiles (${records[0].designation}, ${records[1].designation})...`);
      ({ beforeCount } = await deputationPage.addMultipleDeputations(records));
      afterCount = await deputationPage.waitForSectionTileCount(
        /Deputation Details/i,
        '#section-3',
        beforeCount + 2
      );
      console.log(`[LOG] [Deputation Multi-Tile] Tile count increased: ${beforeCount} -> ${afterCount}`);

      expect(afterCount).toBe(beforeCount + 2);
      await expect(page.locator('#section-3')).toContainText('Additional Director General');
      await expect(page.locator('#section-3')).toContainText('Additional Secretary');
    });

    await test.step('Sign out cleanly from portal', async () => {
      console.log('[LOG] Signing out after Deputation multi-tile test...');
      await deputationPage.signOut();
    });
  });

  test('Duplicate/Same Data: should handle adding Deputation tile with identical data', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Deputation Details');
    await allure.story('Duplicate submission handling');
    await allure.severity('normal');
    await allure.description('Saves a Deputation tile, resubmits identical data, and verifies duplicate rejection toast without increasing tile count.');

    const deputationPage = new DeputationDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to verify Deputation duplicate handling...');
      await deputationPage.loginAndNavigateToProfile();
    });

    const randMonth = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
    const randDay = String(1 + Math.floor(Math.random() * 20)).padStart(2, '0');
    const startYear = 2014 + Math.floor(Math.random() * 4);
    const duplicateRecord = {
      designation: 'Conservator of Forests',
      phone: `789456${Date.now().toString().slice(-4)}`,
      state: 'Kerala',
      startDate: `${startYear}-${randMonth}-${randDay}`,
      endDate: `${startYear + 1}-${randMonth}-${randDay}`,
      tenureType: '2 Years',
      ministry: 'Ayush',
      department: 'Coir Development',
      office: 'Addl.Principal Chief Conservator Of Forests (Ihrd)',
      deputationType: 'Inter Cadre Deputation',
    };

    let countAfterFirst = 0;
    await test.step('Save initial Deputation record', async () => {
      console.log(`[LOG] Saving baseline Deputation record (${duplicateRecord.startDate} .. ${duplicateRecord.endDate})...`);
      await deputationPage.addAndSaveDeputation(duplicateRecord);
      countAfterFirst = await deputationPage.getSectionTileCount(/Deputation Details/i, '#section-3');
      console.log(`[LOG] Count after first save: ${countAfterFirst}`);
    });

    await test.step('Resubmit identical Deputation record and verify duplicate toast', async () => {
      console.log('[LOG] Resubmitting identical Deputation data to test duplicate protection...');
      const dialog = await deputationPage.openAddModal();
      await deputationPage.fillForm(dialog, duplicateRecord);
      const outcome = await deputationPage.submitAndInspectOutcome(dialog);
      const countAfterSecond = await deputationPage.getSectionTileCount(/Deputation Details/i, '#section-3');

      console.log('[LOG] [Deputation Duplicate Outcome]:', JSON.stringify({ ...outcome, countAfterFirst, countAfterSecond }));
      expect(countAfterSecond).toBe(countAfterFirst);
      expect(outcome.toastMessages.join(' ')).toMatch(/already exists/i);
    });

    await test.step('Sign out cleanly from portal', async () => {
      console.log('[LOG] Signing out after Deputation duplicate test...');
      await deputationPage.signOut();
    });
  });

  test('Negative: should show required field validation errors when submitting empty Deputation form', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Deputation Details');
    await allure.story('Negative validation - empty required fields');
    await allure.severity('normal');
    await allure.description('Submits a blank Add Deputation modal and verifies all 8 required field error messages are displayed.');

    const deputationPage = new DeputationDetailsPage(page);

    await test.step('Login and open empty Add Deputation modal', async () => {
      console.log('[LOG] Logging in to test empty Deputation form validation...');
      await deputationPage.loginAndNavigateToProfile();
    });

    await test.step('Click Save with empty fields and verify inline validation errors', async () => {
      const dialog = await deputationPage.openAddModal();
      console.log('[LOG] Submitting blank Deputation form...');
      const { inlineErrors } = await deputationPage.submitExpectingFailure(dialog, [
        /Designation is required/i,
        /State is required/i,
        /Start Date is required/i,
        /Tenure Type is required/i,
        /Ministry\/Department is required/i,
        /Department is required/i,
        /Office is required/i,
        /Deputation Type is required/i,
      ]);
      console.log('[LOG] [Deputation Empty Errors]:', inlineErrors);
      await deputationPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await deputationPage.signOut();
    });
  });

  test('Negative: should reject invalid 5-digit phone number and End Date earlier than Start Date', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Deputation Details');
    await allure.story('Negative validation - phone length & inverted date range');
    await allure.severity('normal');
    await allure.description('Enters a 5-digit phone number and an End Date earlier than Start Date, verifying specific field validation errors.');

    const deputationPage = new DeputationDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test invalid phone and date range in Deputation...');
      await deputationPage.loginAndNavigateToProfile();
    });

    await test.step('Enter invalid phone (12345) and inverted dates, then verify rejection', async () => {
      const dialog = await deputationPage.openAddModal();
      console.log('[LOG] Filling 5-digit phone "12345" and End Date (2020-01-01) < Start Date (2023-12-12)...');
      await deputationPage.fillForm(dialog, {
        phone: '12345',
        startDate: '2023-12-12',
        endDate: '2020-01-01',
      });

      const { inlineErrors } = await deputationPage.submitExpectingFailure(dialog, [
        /Phone number must be 10 digits/i,
        /End date should be after start date/i,
      ]);
      console.log('[LOG] [Deputation Invalid Phone/Date Errors]:', inlineErrors);
      await deputationPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await deputationPage.signOut();
    });
  });
});
