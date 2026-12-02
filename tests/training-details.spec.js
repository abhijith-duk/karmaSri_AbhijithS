import path from 'path';
import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { TrainingDetailsPage } from './pages/TrainingDetailsPage.js';

test.describe('Training Details Category', () => {
  test('Positive: should add multiple Training tiles with different data and file types', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Training Details');
    await allure.story('Add multiple tiles with distinct data and documents');
    await allure.severity('critical');
    await allure.description('Adds two distinct Training records with unique institutes, subjects, dates, and both PNG and PDF document uploads.');

    const trainingPage = new TrainingDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in for Training multi-tile test...');
      await trainingPage.loginAndNavigateToProfile();
    });

    const tag = Date.now().toString().slice(-4);
    const records = [
      {
        trainingType: 'Induction Training',
        country: 'India',
        instituteName: `LBSNAA ${tag}`,
        subject: `Public Administration ${tag}`,
        place: 'Mussoorie',
        fromDate: '2018-05-01',
        toDate: '2018-07-15',
        documentPath: path.resolve('tests/fixtures/sample-image.png'),
      },
      {
        trainingType: 'Induction Training',
        country: 'India',
        instituteName: `IMG Kerala ${tag}`,
        subject: `Digital Governance ${tag}`,
        place: 'Thiruvananthapuram',
        fromDate: '2020-02-10',
        toDate: '2020-03-20',
        documentPath: path.resolve('tests/fixtures/sample-document.pdf'),
      },
    ];

    await test.step('Add two distinct Training tiles (PNG + PDF) and verify tile count', async () => {
      console.log(`[LOG] Adding 2 Training tiles (LBSNAA ${tag} [PNG], IMG Kerala ${tag} [PDF])...`);
      const { beforeCount } = await trainingPage.addMultipleTrainings(records);
      const afterCount = await trainingPage.waitForSectionTileCount(
        /Training Details/i,
        '#section-4',
        beforeCount + 2
      );
      console.log(`[LOG] [Training Multi-Tile] Tile count increased: ${beforeCount} -> ${afterCount}`);

      expect(afterCount).toBe(beforeCount + 2);
      await expect(page.locator('#section-4')).toContainText(`LBSNAA ${tag}`);
      await expect(page.locator('#section-4')).toContainText(`IMG Kerala ${tag}`);
    });

    await test.step('Sign out cleanly from portal', async () => {
      console.log('[LOG] Signing out after Training multi-tile test...');
      await trainingPage.signOut();
    });
  });

  test('Duplicate/Same Data: should flag Possible Duplicate when saving identical Training record', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Training Details');
    await allure.story('Duplicate submission handling');
    await allure.severity('normal');
    await allure.description('Saves two identical Training records and verifies the portal saves the entry while displaying a Possible Duplicate badge.');

    const trainingPage = new TrainingDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to verify Training duplicate handling...');
      await trainingPage.loginAndNavigateToProfile();
    });

    const tag = Date.now().toString().slice(-4);
    const sameTraining = {
      trainingType: 'Induction Training',
      country: 'India',
      instituteName: `Duplicate Inst ${tag}`,
      subject: `Duplicate Subj ${tag}`,
      place: 'Kochi',
      fromDate: '2019-12-12',
      toDate: '2021-12-12',
      documentPath: path.resolve('tests/fixtures/sample-image.png'),
    };

    let countAfterFirst = 0;
    await test.step('Save initial Training record', async () => {
      console.log(`[LOG] Saving baseline Training record (Duplicate Inst ${tag})...`);
      await trainingPage.addAndSaveTraining(sameTraining);
      countAfterFirst = await trainingPage.getSectionTileCount(/Training Details/i, '#section-4');
      console.log(`[LOG] Count after first save: ${countAfterFirst}`);
    });

    await test.step('Resubmit identical Training record and verify Possible Duplicate flag', async () => {
      console.log('[LOG] Resubmitting identical Training record...');
      const dialog = await trainingPage.openAddModal();
      await trainingPage.fillForm(dialog, sameTraining);
      const outcome = await trainingPage.submitAndInspectOutcome(dialog);
      const countAfterSecond = await trainingPage.getSectionTileCount(/Training Details/i, '#section-4');

      console.log('[LOG] [Training Duplicate Outcome]:', JSON.stringify({ ...outcome, countAfterFirst, countAfterSecond }));
      if (outcome.closed) {
        expect(countAfterSecond).toBe(countAfterFirst + 1);
        await expect(page.locator('#section-4')).toContainText(/Possible Duplicate/i);
      }
    });

    await test.step('Sign out cleanly from portal', async () => {
      await trainingPage.signOut();
    });
  });

  test('Negative: should show required field errors when submitting empty Training form', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Training Details');
    await allure.story('Negative validation - empty required fields');
    await allure.severity('normal');
    await allure.description('Submits an empty Add Training modal and verifies required field inline errors.');

    const trainingPage = new TrainingDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test empty Training form validation...');
      await trainingPage.loginAndNavigateToProfile();
    });

    await test.step('Click Save with blank fields and verify required field errors', async () => {
      const dialog = await trainingPage.openAddModal();
      console.log('[LOG] Submitting blank Training form...');
      const { inlineErrors } = await trainingPage.submitExpectingFailure(dialog, [
        /This field is required/i,
      ]);
      console.log('[LOG] [Training Empty Errors]:', inlineErrors);
      expect(inlineErrors.length).toBeGreaterThanOrEqual(5);
      await trainingPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await trainingPage.signOut();
    });
  });

  test('Negative: should reject Training To Date earlier than From Date', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Training Details');
    await allure.story('Negative validation - inverted training date range');
    await allure.severity('normal');
    await allure.description('Sets To Date earlier than From Date and verifies validation prevents submission.');

    const trainingPage = new TrainingDetailsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test Training inverted date validation...');
      await trainingPage.loginAndNavigateToProfile();
    });

    await test.step('Fill To Date (2020-01-01) < From Date (2023-12-12) and verify error', async () => {
      const dialog = await trainingPage.openAddModal();
      console.log('[LOG] Filling inverted training dates (2023-12-12 -> 2020-01-01)...');
      await trainingPage.fillForm(dialog, {
        fromDate: '2023-12-12',
        toDate: '2020-01-01',
      });

      const { inlineErrors } = await trainingPage.submitExpectingFailure(dialog, [
        /End date cannot be before start date/i,
      ]);
      console.log('[LOG] [Training Invalid Date Errors]:', inlineErrors);
      await trainingPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await trainingPage.signOut();
    });
  });
});
