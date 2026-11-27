import { test, expect } from '@playwright/test';
import { DeputationDetailsPage } from './pages/DeputationDetailsPage.js';

test.describe('Deputation Details Category', () => {
  test('should add and save Deputation Details', async ({ page }) => {
    const deputationPage = new DeputationDetailsPage(page);

    await deputationPage.loginAndNavigateToProfile();

    await deputationPage.addAndSaveDeputation({
      designation: 'Assistant Inspector General',
      phone: '7894569856',
      state: 'Kerala',
      startDate: '2019-12-12',
      endDate: '2022-12-12',
      tenureType: '2 Years',
      ministry: 'Ayush',
      department: 'Coir Development',
      office: 'Addl.Principal Chief Conservator Of Forests (Ihrd)',
      deputationType: 'Inter Cadre Deputation',
    });

    await expect(page.locator('#section-3')).toContainText(/Complete|Assistant Inspector General/i);
    await deputationPage.signOut();
  });
});
