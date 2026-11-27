import { test, expect } from '@playwright/test';
import { AwardsPublicationsPage } from './pages/AwardsPublicationsPage.js';

test.describe('Awards and Publications Category', () => {
  test('should add and save Award Details', async ({ page }) => {
    const awardsPage = new AwardsPublicationsPage(page);

    await awardsPage.loginAndNavigateToProfile();

    const awardName = `Test Award ${Date.now().toString().slice(-5)}`;
    await awardsPage.addAndSaveAward({
      awardName,
      category: 'Personal Award',
      receivedOn: '2026-05-13',
      awardedBy: 'Kudsit',
      description: 'test description',
    });

    await expect(page.locator('#section-5')).toContainText(/Complete|Personal Award|Kudsit/i);
    await awardsPage.signOut();
  });
});
