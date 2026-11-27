import path from 'path';
import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 5: Awards and Publications.
 */
export class AwardsPublicationsPage extends ProfileBasePage {
  /**
   * Opens Awards and Publications, clicks Add Award, fills the form, uploads a file, and saves.
   * @param {Object} data
   */
  async addAndSaveAward(data = {}) {
    const config = {
      awardName: data.awardName || `Test Award ${Date.now().toString().slice(-5)}`,
      category: data.category || 'Personal Award',
      receivedOn: data.receivedOn || '2026-05-13',
      awardedBy: data.awardedBy || 'Kudsit',
      description: data.description || 'test description',
      documentPath: data.documentPath || path.resolve('tests/fixtures/sample-image.png'),
    };

    const dialog = await this.openSectionAndClickAdd(
      '#section-5',
      /Awards and Publications/i,
      /Add Award/i
    );

    await dialog.locator('input[name="rew_name"]').fill(config.awardName);

    await this.selectModalDropdown(
      dialog,
      dialog.getByRole('button', { name: /Select Category/i }),
      config.category
    );

    await dialog.locator('input[name="received_on"]').fill(config.receivedOn);
    await dialog.locator('textarea[name="rew_from"]').fill(config.awardedBy);
    await dialog.locator('textarea[name="rew_description"]').fill(config.description);

    await dialog.locator('#award-file-upload').setInputFiles(config.documentPath);

    await this.saveAndVerifyClosed(dialog);
  }
}
