import path from 'path';
import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 4: Training Details.
 */
export class TrainingDetailsPage extends ProfileBasePage {
  /**
   * Opens Training Details, clicks Add Training, fills the form, uploads a file, and saves.
   * @param {Object} data
   */
  async addAndSaveTraining(data = {}) {
    const config = {
      trainingType: data.trainingType || 'Induction Training',
      country: data.country || 'India',
      instituteName: data.instituteName || 'Test',
      subject: data.subject || 'Test subject',
      place: data.place || 'Kerala test',
      fromDate: data.fromDate || '2019-12-12',
      toDate: data.toDate || '2021-12-12',
      documentPath: data.documentPath || path.resolve('tests/fixtures/sample-image.png'),
    };

    const dialog = await this.openSectionAndClickAdd(
      '#section-4',
      /Training Details/i,
      /Add Training/i
    );

    await this.selectModalDropdown(
      dialog,
      dialog.getByRole('button', { name: /Select Training Type/i }),
      config.trainingType
    );
    await this.selectModalDropdown(
      dialog,
      dialog.getByRole('button', { name: /Select Country/i }),
      config.country
    );

    await dialog.locator('input[name="institute_name"]').fill(config.instituteName);
    await dialog.locator('input[name="subject"]').fill(config.subject);
    await dialog.locator('input[name="place"]').fill(config.place);
    await dialog.locator('input[name="training_from"]').fill(config.fromDate);
    await dialog.locator('input[name="training_to"]').fill(config.toDate);

    await dialog.locator('#file-upload').setInputFiles(config.documentPath);

    await this.saveAndVerifyClosed(dialog);
  }
}
