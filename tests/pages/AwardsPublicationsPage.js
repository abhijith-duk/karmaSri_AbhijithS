import path from 'path';
import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 5: Awards and Publications.
 */
export class AwardsPublicationsPage extends ProfileBasePage {
  static SECTION_ID = '#section-5';
  static SECTION_REGEX = /Awards and Publications/i;
  static ADD_REGEX = /Add Award/i;

  /**
   * Opens the Add Award modal and returns its dialog locator.
   */
  async openAddModal() {
    return this.openSectionAndClickAdd(
      AwardsPublicationsPage.SECTION_ID,
      AwardsPublicationsPage.SECTION_REGEX,
      AwardsPublicationsPage.ADD_REGEX
    );
  }

  /**
   * Fills any provided fields in the Awards and Publications modal.
   * @param {import('@playwright/test').Locator} dialog
   * @param {Object} data
   */
  async fillForm(dialog, data = {}) {
    if (data.awardName !== undefined) {
      await dialog.locator('input[name="rew_name"]').fill(data.awardName);
    }
    if (data.category !== undefined) {
      await this.selectModalDropdown(
        dialog,
        dialog.getByRole('button', { name: /Select Category/i }),
        data.category
      );
    }
    if (data.receivedOn !== undefined) {
      await dialog.locator('input[name="received_on"]').fill(data.receivedOn);
    }
    if (data.awardedBy !== undefined) {
      await dialog.locator('textarea[name="rew_from"]').fill(data.awardedBy);
    }
    if (data.description !== undefined) {
      await dialog.locator('textarea[name="rew_description"]').fill(data.description);
    }
    if (data.documentPath !== undefined && data.documentPath !== null) {
      await dialog.locator('#award-file-upload').setInputFiles(data.documentPath);
    }
  }

  /**
   * Opens Awards and Publications, fills a complete record, and saves.
   * @param {Object} data
   */
  async addAndSaveAward(data = {}) {
    const config = {
      awardName: data.awardName ?? `Test Award ${Date.now().toString().slice(-5)}`,
      category: data.category ?? 'Personal Award',
      receivedOn: data.receivedOn ?? '2026-05-13',
      awardedBy: data.awardedBy ?? 'Kudsit',
      description: data.description ?? 'test description',
      documentPath: data.documentPath === undefined ? path.resolve('tests/fixtures/sample-image.png') : data.documentPath,
    };

    const dialog = await this.openAddModal();
    await this.fillForm(dialog, config);
    await this.saveAndVerifyClosed(dialog);
  }

  /**
   * Adds multiple Award tiles sequentially and returns before/after tile counts.
   * @param {Object[]} records
   */
  async addMultipleAwards(records) {
    await this.expandSection(AwardsPublicationsPage.SECTION_ID, AwardsPublicationsPage.SECTION_REGEX);
    const beforeCount = await this.getSectionTileCount(
      AwardsPublicationsPage.SECTION_REGEX,
      AwardsPublicationsPage.SECTION_ID
    );
    for (const record of records) {
      await this.addAndSaveAward(record);
    }
    const afterCount = await this.getSectionTileCount(
      AwardsPublicationsPage.SECTION_REGEX,
      AwardsPublicationsPage.SECTION_ID
    );
    return { beforeCount, afterCount };
  }
}
