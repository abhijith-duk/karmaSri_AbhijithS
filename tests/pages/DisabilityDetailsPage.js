import path from 'path';
import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 6: Disability Details.
 */
export class DisabilityDetailsPage extends ProfileBasePage {
  static SECTION_ID = '#section-6';
  static SECTION_REGEX = /Disability Details/i;
  static ADD_REGEX = /Add Disability/i;

  /**
   * Opens the Add Disability modal and returns its dialog locator.
   */
  async openAddModal() {
    return this.openSectionAndClickAdd(
      DisabilityDetailsPage.SECTION_ID,
      DisabilityDetailsPage.SECTION_REGEX,
      DisabilityDetailsPage.ADD_REGEX
    );
  }

  /**
   * Fills any provided fields in the Disability Details modal.
   * @param {import('@playwright/test').Locator} dialog
   * @param {Object} data
   */
  async fillForm(dialog, data = {}) {
    if (data.disabilityType !== undefined) {
      await this.selectModalDropdown(
        dialog,
        dialog.getByRole('button', { name: /Select Disability Type/i }),
        data.disabilityType
      );
    }
    if (data.percentage !== undefined) {
      await dialog.locator('input[name="disability_perc"]').fill(String(data.percentage));
    }
    if (data.udidNumber !== undefined) {
      await dialog.locator('input[name="udid_number"]').fill(data.udidNumber);
    }
    if (data.validUpTo !== undefined) {
      await dialog.locator('input[name="dis_valid_up_to"]').fill(data.validUpTo);
    }
    if (data.documentPath !== undefined && data.documentPath !== null) {
      await dialog.locator('#disability-file-upload').setInputFiles(data.documentPath);
    }
  }

  /**
   * Opens Disability Details, fills a complete record, and saves.
   * @param {Object} data
   */
  async addAndSaveDisability(data = {}) {
    const config = {
      disabilityType: data.disabilityType ?? 'Sickle Cell Disease',
      percentage: data.percentage ?? '45',
      udidNumber: data.udidNumber ?? `FG${Math.floor(10000000 + Math.random() * 89999999)}`,
      validUpTo: data.validUpTo ?? '2026-11-30',
      documentPath: data.documentPath === undefined ? path.resolve('tests/fixtures/sample-document.pdf') : data.documentPath,
    };

    const dialog = await this.openAddModal();
    await this.fillForm(dialog, config);
    await this.saveAndVerifyClosed(dialog);
  }

  /**
   * Adds multiple Disability tiles sequentially and returns before/after tile counts.
   * @param {Object[]} records
   */
  async addMultipleDisabilities(records) {
    await this.expandSection(DisabilityDetailsPage.SECTION_ID, DisabilityDetailsPage.SECTION_REGEX);
    const beforeCount = await this.getSectionTileCount(
      DisabilityDetailsPage.SECTION_REGEX,
      DisabilityDetailsPage.SECTION_ID
    );
    let currentExpected = beforeCount;
    for (const record of records) {
      await this.addAndSaveDisability(record);
      currentExpected++;
      await this.waitForSectionTileCount(
        DisabilityDetailsPage.SECTION_REGEX,
        DisabilityDetailsPage.SECTION_ID,
        currentExpected
      );
      await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => { });
    }
    const afterCount = await this.getSectionTileCount(
      DisabilityDetailsPage.SECTION_REGEX,
      DisabilityDetailsPage.SECTION_ID
    );
    return { beforeCount, afterCount };
  }
}
