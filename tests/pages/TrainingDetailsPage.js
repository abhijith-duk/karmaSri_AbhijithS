import path from 'path';
import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 4: Training Details.
 */
export class TrainingDetailsPage extends ProfileBasePage {
  static SECTION_ID = '#section-4';
  static SECTION_REGEX = /Training Details/i;
  static ADD_REGEX = /Add Training/i;

  /**
   * Opens the Add Training modal and returns its dialog locator.
   */
  async openAddModal() {
    return this.openSectionAndClickAdd(
      TrainingDetailsPage.SECTION_ID,
      TrainingDetailsPage.SECTION_REGEX,
      TrainingDetailsPage.ADD_REGEX
    );
  }

  /**
   * Fills any provided fields in the Training Details modal.
   * @param {import('@playwright/test').Locator} dialog
   * @param {Object} data
   */
  async fillForm(dialog, data = {}) {
    if (data.trainingType !== undefined) {
      await this.selectModalDropdown(
        dialog,
        dialog.getByRole('button', { name: /Select Training Type/i }),
        data.trainingType
      );
    }
    if (data.country !== undefined) {
      await this.selectModalDropdown(
        dialog,
        dialog.getByRole('button', { name: /Select Country/i }),
        data.country
      );
    }
    if (data.instituteName !== undefined) {
      await dialog.locator('input[name="institute_name"]').fill(data.instituteName);
    }
    if (data.subject !== undefined) {
      await dialog.locator('input[name="subject"]').fill(data.subject);
    }
    if (data.place !== undefined) {
      await dialog.locator('input[name="place"]').fill(data.place);
    }
    if (data.fromDate !== undefined) {
      await dialog.locator('input[name="training_from"]').fill(data.fromDate);
    }
    if (data.toDate !== undefined) {
      await dialog.locator('input[name="training_to"]').fill(data.toDate);
    }
    if (data.documentPath !== undefined && data.documentPath !== null) {
      await dialog.locator('#file-upload').setInputFiles(data.documentPath);
    }
  }

  /**
   * Opens Training Details, fills a complete record, and saves.
   * @param {Object} data
   */
  async addAndSaveTraining(data = {}) {
    const config = {
      trainingType: data.trainingType ?? 'Induction Training',
      country: data.country ?? 'India',
      instituteName: data.instituteName ?? 'Test Institute',
      subject: data.subject ?? 'Test Subject',
      place: data.place ?? 'Thiruvananthapuram',
      fromDate: data.fromDate ?? '2019-12-12',
      toDate: data.toDate ?? '2021-12-12',
      documentPath: data.documentPath === undefined ? path.resolve('tests/fixtures/sample-image.png') : data.documentPath,
    };

    const dialog = await this.openAddModal();
    await this.fillForm(dialog, config);
    await this.saveAndVerifyClosed(dialog);
  }

  /**
   * Adds multiple Training tiles sequentially and returns before/after tile counts.
   * @param {Object[]} records
   */
  async addMultipleTrainings(records) {
    await this.expandSection(TrainingDetailsPage.SECTION_ID, TrainingDetailsPage.SECTION_REGEX);
    const beforeCount = await this.getSectionTileCount(
      TrainingDetailsPage.SECTION_REGEX,
      TrainingDetailsPage.SECTION_ID
    );
    for (const record of records) {
      await this.addAndSaveTraining(record);
    }
    const afterCount = await this.getSectionTileCount(
      TrainingDetailsPage.SECTION_REGEX,
      TrainingDetailsPage.SECTION_ID
    );
    return { beforeCount, afterCount };
  }
}
