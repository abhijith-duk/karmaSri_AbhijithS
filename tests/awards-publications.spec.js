import path from 'path';
import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { AwardsPublicationsPage } from './pages/AwardsPublicationsPage.js';

test.describe('Awards and Publications Category', () => {
  test('Positive: should add multiple Award tiles with different data and documents', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Awards and Publications');
    await allure.story('Add multiple tiles with distinct data and documents');
    await allure.severity('critical');
    await allure.description('Adds two distinct Award records with unique names, dates, organizations, and both PNG and PDF document uploads.');

    const awardsPage = new AwardsPublicationsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in for Awards multi-tile test...');
      await awardsPage.loginAndNavigateToProfile();
    });

    const tag = Date.now().toString().slice(-4);
    const records = [
      {
        awardName: `Excellence Award ${tag}`,
        category: 'Personal Award',
        receivedOn: '2024-05-13',
        awardedBy: 'Government of Kerala',
        description: 'Recognized for public service delivery.',
        documentPath: path.resolve('tests/fixtures/sample-image.png'),
      },
      {
        awardName: `Innovation Citation ${tag}`,
        category: 'Personal Award',
        receivedOn: '2025-01-26',
        awardedBy: 'Digital University Kerala',
        description: 'Digital governance initiative award.',
        documentPath: path.resolve('tests/fixtures/sample-document.pdf'),
      },
    ];

    await test.step('Add two distinct Award tiles and verify updated tile count', async () => {
      console.log(`[LOG] Adding 2 Award tiles (Excellence Award ${tag} [PNG], Innovation Citation ${tag} [PDF])...`);
      const { beforeCount } = await awardsPage.addMultipleAwards(records);
      const afterCount = await awardsPage.waitForSectionTileCount(
        /Awards and Publications/i,
        '#section-5',
        beforeCount + 2
      );
      console.log(`[LOG] [Awards Multi-Tile] Tile count increased: ${beforeCount} -> ${afterCount}`);

      expect(afterCount).toBe(beforeCount + 2);
      await expect(page.locator('#section-5')).toContainText('Government of Kerala');
      await expect(page.locator('#section-5')).toContainText('Digital University Kerala');
    });

    await test.step('Sign out cleanly from portal', async () => {
      console.log('[LOG] Signing out after Awards multi-tile test...');
      await awardsPage.signOut();
    });
  });

  test('Duplicate/Same Data: should handle submitting identical Award data twice', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Awards and Publications');
    await allure.story('Duplicate submission handling');
    await allure.severity('normal');
    await allure.description('Saves an Award record, resubmits identical data, and verifies duplicate toast rejection keeps the modal open and tile count unchanged.');

    const awardsPage = new AwardsPublicationsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to verify Awards duplicate handling...');
      await awardsPage.loginAndNavigateToProfile();
    });

    const tag = Date.now().toString().slice(-4);
    const sameAward = {
      awardName: `Same Award ${tag}`,
      category: 'Personal Award',
      receivedOn: '2025-05-13',
      awardedBy: `Same Org ${tag}`,
      description: 'duplicate check description',
      documentPath: path.resolve('tests/fixtures/sample-image.png'),
    };

    let countAfterFirst = 0;
    await test.step('Save initial Award record', async () => {
      console.log(`[LOG] Saving baseline Award record (Same Award ${tag})...`);
      await awardsPage.addAndSaveAward(sameAward);
      countAfterFirst = await awardsPage.getSectionTileCount(/Awards and Publications/i, '#section-5');
      console.log(`[LOG] Count after first save: ${countAfterFirst}`);
    });

    await test.step('Resubmit identical Award record and verify duplicate error toast', async () => {
      console.log('[LOG] Resubmitting identical Award details...');
      const dialog = await awardsPage.openAddModal();
      await awardsPage.fillForm(dialog, sameAward);
      const outcome = await awardsPage.submitAndInspectOutcome(dialog);
      const countAfterSecond = await awardsPage.getSectionTileCount(/Awards and Publications/i, '#section-5');

      console.log('[LOG] [Awards Duplicate Outcome]:', JSON.stringify({ ...outcome, countAfterFirst, countAfterSecond }));
      expect(outcome.closed).toBe(false);
      expect(countAfterSecond).toBe(countAfterFirst);
      expect(outcome.toastMessages.join(' ')).toMatch(/already exists/i);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await awardsPage.signOut();
    });
  });

  test('Negative: should show required field and document upload errors on empty Award submit', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Awards and Publications');
    await allure.story('Negative validation - empty required fields');
    await allure.severity('normal');
    await allure.description('Submits a blank Add Award modal and verifies required text, category, and document upload validation errors.');

    const awardsPage = new AwardsPublicationsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test empty Awards form validation...');
      await awardsPage.loginAndNavigateToProfile();
    });

    await test.step('Click Save with blank fields and verify validation errors', async () => {
      const dialog = await awardsPage.openAddModal();
      console.log('[LOG] Submitting blank Award form...');
      const { inlineErrors } = await awardsPage.submitExpectingFailure(dialog, [
        /This field is required/i,
        /Award category is required/i,
        /Document upload is required/i,
      ]);
      console.log('[LOG] [Awards Empty Errors]:', inlineErrors);
      await awardsPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await awardsPage.signOut();
    });
  });

  test('Negative: should require document upload even when all Award text/date fields are filled', async ({ page }) => {
    await allure.epic('KARMASRI Officer Profile');
    await allure.feature('Awards and Publications');
    await allure.story('Negative validation - missing mandatory document');
    await allure.severity('normal');
    await allure.description('Fills all Award text, category, and date fields without attaching a file and verifies Document upload is required error.');

    const awardsPage = new AwardsPublicationsPage(page);

    await test.step('Login and navigate to Officer Profile', async () => {
      console.log('[LOG] Logging in to test missing document validation in Awards...');
      await awardsPage.loginAndNavigateToProfile();
    });

    await test.step('Fill text/date fields without file upload and verify upload error', async () => {
      const dialog = await awardsPage.openAddModal();
      console.log('[LOG] Filling all Award fields except supporting document upload...');
      await awardsPage.fillForm(dialog, {
        awardName: 'Award Without Document',
        category: 'Personal Award',
        receivedOn: '2025-08-15',
        awardedBy: 'Kudsit QA',
        description: 'Testing missing required upload',
      });

      const { inlineErrors } = await awardsPage.submitExpectingFailure(dialog, [
        /Document upload is required/i,
      ]);
      console.log('[LOG] [Awards Missing Document Error]:', inlineErrors);
      await awardsPage.closeModal(dialog);
    });

    await test.step('Sign out cleanly from portal', async () => {
      await awardsPage.signOut();
    });
  });
});
