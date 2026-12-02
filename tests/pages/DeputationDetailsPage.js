import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 3: Deputation Details.
 */
export class DeputationDetailsPage extends ProfileBasePage {
  static SECTION_ID = '#section-3';
  static SECTION_REGEX = /Deputation Details/i;
  static ADD_REGEX = /Add Deputation/i;

  /**
   * Opens the Add Deputation modal and returns its dialog locator.
   */
  async openAddModal() {
    return this.openSectionAndClickAdd(
      DeputationDetailsPage.SECTION_ID,
      DeputationDetailsPage.SECTION_REGEX,
      DeputationDetailsPage.ADD_REGEX
    );
  }

  /**
   * Fills any provided fields in the Deputation Details modal.
   * @param {import('@playwright/test').Locator} dialog
   * @param {Object} data
   */
  async fillForm(dialog, data = {}) {
    if (data.designation !== undefined) {
      const designationInput = dialog.locator('input[name="cen_designation"]');
      await designationInput.click();
      await this.page.waitForTimeout(300);
      const suggestion = dialog.getByText(data.designation, { exact: false }).first();
      if (await suggestion.isVisible().catch(() => false)) {
        await suggestion.click();
      } else {
        await designationInput.fill(data.designation);
        await this.page.waitForTimeout(400);
        if (await suggestion.isVisible().catch(() => false)) {
          await suggestion.click();
        }
      }
    }

    if (data.phone !== undefined) {
      await dialog.locator('input[name="phone_no"]').fill(String(data.phone));
    }
    if (data.state !== undefined) {
      await this.selectModalDropdown(dialog, dialog.locator('#state_id'), data.state);
    }
    if (data.startDate !== undefined) {
      await dialog.locator('input[name="start_date"]').fill(data.startDate);
    }
    if (data.endDate !== undefined) {
      await dialog.locator('input[name="end_date"]').fill(data.endDate);
    }
    if (data.tenureType !== undefined) {
      await this.selectModalDropdown(dialog, dialog.locator('#tenure_id'), data.tenureType);
    }
    if (data.ministry !== undefined) {
      await this.selectModalDropdown(dialog, dialog.locator('#cen_min_id'), data.ministry);
    }
    if (data.department !== undefined) {
      await this.selectModalDropdown(dialog, dialog.locator('#cen_dept_id'), data.department);
    }
    if (data.office !== undefined) {
      await this.selectModalDropdown(dialog, dialog.locator('#cen_org_id'), data.office);
    }
    if (data.deputationType !== undefined) {
      await this.selectModalDropdown(dialog, dialog.locator('#deputation_type'), data.deputationType);
    }
  }

  /**
   * Opens Deputation Details, fills a complete record (with sensible defaults), and saves.
   * @param {Object} data
   */
  async addAndSaveDeputation(data = {}) {
    const config = {
      designation: data.designation ?? 'Assistant Inspector General',
      phone: data.phone ?? '7894569856',
      state: data.state ?? 'Kerala',
      startDate: data.startDate ?? '2019-12-12',
      endDate: data.endDate ?? '2022-12-12',
      tenureType: data.tenureType ?? '2 Years',
      ministry: data.ministry ?? 'Ayush',
      department: data.department ?? 'Coir Development',
      office: data.office ?? 'Addl.Principal Chief Conservator Of Forests (Ihrd)',
      deputationType: data.deputationType ?? 'Inter Cadre Deputation',
    };

    const dialog = await this.openAddModal();
    await this.fillForm(dialog, config);
    await this.saveAndVerifyClosed(dialog);
  }

  /**
   * Adds multiple Deputation tiles sequentially and returns before/after tile counts.
   * @param {Object[]} records
   */
  async addMultipleDeputations(records) {
    await this.expandSection(DeputationDetailsPage.SECTION_ID, DeputationDetailsPage.SECTION_REGEX);
    const beforeCount = await this.getSectionTileCount(
      DeputationDetailsPage.SECTION_REGEX,
      DeputationDetailsPage.SECTION_ID
    );
    for (const record of records) {
      await this.addAndSaveDeputation(record);
    }
    const afterCount = await this.getSectionTileCount(
      DeputationDetailsPage.SECTION_REGEX,
      DeputationDetailsPage.SECTION_ID
    );
    return { beforeCount, afterCount };
  }
}
