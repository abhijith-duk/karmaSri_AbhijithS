import { ProfileBasePage } from './ProfileBasePage.js';

/**
 * Page object / test case class for Profile Section 3: Deputation Details.
 */
export class DeputationDetailsPage extends ProfileBasePage {
  /**
   * Opens Deputation Details, clicks Add Deputation, fills the form, and saves.
   * @param {Object} data
   */
  async addAndSaveDeputation(data = {}) {
    const config = {
      designation: data.designation || 'Assistant Inspector General',
      phone: data.phone || '7894569856',
      state: data.state || 'Kerala',
      startDate: data.startDate || '2019-12-12',
      endDate: data.endDate || '2022-12-12',
      tenureType: data.tenureType || '2 Years',
      ministry: data.ministry || 'Ayush',
      department: data.department || 'Coir Development',
      office: data.office || 'Addl.Principal Chief Conservator Of Forests (Ihrd)',
      deputationType: data.deputationType || 'Inter Cadre Deputation',
    };

    const dialog = await this.openSectionAndClickAdd(
      '#section-3',
      /Deputation Details/i,
      /Add Deputation/i
    );

    // Designation autocomplete input (scoped inside the open dialog to avoid inert background cards)
    const designationInput = dialog.locator('input[name="cen_designation"]');
    await designationInput.click();
    await this.page.waitForTimeout(300);
    const suggestion = dialog.getByText(config.designation, { exact: false }).first();
    if (await suggestion.isVisible().catch(() => false)) {
      await suggestion.click();
    } else {
      await designationInput.fill(config.designation);
      await this.page.waitForTimeout(400);
      if (await suggestion.isVisible().catch(() => false)) {
        await suggestion.click();
      }
    }

    await dialog.locator('input[name="phone_no"]').fill(config.phone);

    await this.selectModalDropdown(dialog, dialog.locator('#state_id'), config.state);

    await dialog.locator('input[name="start_date"]').fill(config.startDate);
    await dialog.locator('input[name="end_date"]').fill(config.endDate);

    await this.selectModalDropdown(dialog, dialog.locator('#tenure_id'), config.tenureType);
    await this.selectModalDropdown(dialog, dialog.locator('#cen_min_id'), config.ministry);
    await this.selectModalDropdown(dialog, dialog.locator('#cen_dept_id'), config.department);
    await this.selectModalDropdown(dialog, dialog.locator('#cen_org_id'), config.office);
    await this.selectModalDropdown(dialog, dialog.locator('#deputation_type'), config.deputationType);

    await this.saveAndVerifyClosed(dialog);
  }
}
