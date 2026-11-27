import { test, expect } from '@playwright/test';
import { DisabilityDetailsPage } from './pages/DisabilityDetailsPage.js';

test.describe('Disability Details Category', () => {
  test('should add and save Disability Details', async ({ page }) => {
    const disabilityPage = new DisabilityDetailsPage(page);

    await disabilityPage.loginAndNavigateToProfile();

    const udidNumber = `FG${Math.floor(10000000 + Math.random() * 89999999)}`;
    await disabilityPage.addAndSaveDisability({
      disabilityType: 'Sickle Cell Disease',
      percentage: '45',
      udidNumber,
      validUpTo: '2026-11-30',
    });

    await expect(page.locator('#section-6')).toContainText(/Complete|Sickle Cell Disease/i);
    await disabilityPage.signOut();
  });
});
