import path from 'path';
import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 6: Disability Details.
 */
export class DisabilityDetailsPage extends ProfileBasePage {
  /**
   * Opens Disability Details, clicks Add Disability, fills the form, uploads a PDF, and saves.
   * @param {Object} data
   */
  async addAndSaveDisability(data = {}) {
    const config = {
      disabilityType: data.disabilityType || 'Sickle Cell Disease',
      percentage: data.percentage || '45',
      udidNumber: data.udidNumber || `FG${Math.floor(10000000 + Math.random() * 89999999)}`,
      validUpTo: data.validUpTo || '2026-11-30',
      documentPath: data.documentPath || path.resolve('tests/fixtures/sample-document.pdf'),
    };

    const dialog = await this.openSectionAndClickAdd(
      '#section-6',
      /Disability Details/i,
      /Add Disability/i
    );

    await this.selectModalDropdown(
      dialog,
      dialog.getByRole('button', { name: /Select Disability Type/i }),
      config.disabilityType
    );

    await dialog.locator('input[name="disability_perc"]').fill(String(config.percentage));
    await dialog.locator('input[name="udid_number"]').fill(config.udidNumber);
    await dialog.locator('input[name="dis_valid_up_to"]').fill(config.validUpTo);

    await dialog.locator('#disability-file-upload').setInputFiles(config.documentPath);

    await this.saveAndVerifyClosed(dialog);
  }
}
