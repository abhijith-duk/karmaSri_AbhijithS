import { test, expect } from '@playwright/test';
import { TrainingDetailsPage } from './pages/TrainingDetailsPage.js';

test.describe('Training Details Category', () => {
  test('should add and save Training Details', async ({ page }) => {
    const trainingPage = new TrainingDetailsPage(page);

    await trainingPage.loginAndNavigateToProfile();

    await trainingPage.addAndSaveTraining({
      trainingType: 'Induction Training',
      country: 'India',
      instituteName: 'Test',
      subject: 'Test subject',
      place: 'Kerala test',
      fromDate: '2019-12-12',
      toDate: '2021-12-12',
    });

    await expect(page.locator('#section-4')).toContainText(/Complete|Induction Training|Test subject/i);
    await trainingPage.signOut();
  });
});
