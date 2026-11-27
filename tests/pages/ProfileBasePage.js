import { expect } from '@playwright/test';

/**
 * Base page object for KARMASRI Officer Profile category sections.
 * Centralizes authentication, profile navigation, accordion handling,
 * modal dropdown selection, save verification, and sign-out.
 */
export class ProfileBasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.baseUrl = process.env.BASE_URL || 'https://qaaas.cdipd.in';
  }

  /**
   * Signs into the KARMASRI portal and navigates to `/er-profile/`.
   * @param {string} [email]
   * @param {string} [password]
   */
  async loginAndNavigateToProfile(
    email = process.env.LOGIN_EMAIL || 'midhun.sb+103@duk.ac.in',
    password = process.env.LOGIN_PASSWORD || 'Test@123'
  ) {
    await this.page.goto(`${this.baseUrl}/login/`, { waitUntil: 'domcontentloaded' });

    const emailInput = this.page.getByRole('textbox', { name: 'Email address' });
    await emailInput.click();
    await emailInput.fill(email);

    const passwordInput = this.page.getByRole('textbox', { name: 'Password' });
    await passwordInput.click();
    await passwordInput.fill(password);

    // Wait briefly for reCAPTCHA initialization before submitting
    await this.page.waitForTimeout(1000);
    await this.page.getByRole('button', { name: 'Sign in' }).click();

    await this.page.waitForURL((url) => !url.pathname.includes('/login/'), { timeout: 25000 });

    if (!this.page.url().includes('/er-profile/')) {
      const profileLinkOrBtn = this.page.getByRole('link', { name: /Your Profile/i })
        .or(this.page.getByRole('button', { name: /(View|Your) Profile/i }))
        .or(this.page.locator('a[href*="er-profile"]'));

      try {
        await profileLinkOrBtn.first().click({ timeout: 8000 });
        await this.page.waitForURL(/.*er-profile.*/, { timeout: 10000 });
      } catch (_) {
        await this.page.goto(`${this.baseUrl}/er-profile/`, { waitUntil: 'domcontentloaded' });
      }
    }

    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Expands a profile accordion section and opens its Add modal.
   * @param {string} sectionSelector - e.g. '#section-3'
   * @param {RegExp} sectionTitleRegex - e.g. /Deputation Details/i
   * @param {RegExp} addButtonRegex - e.g. /Add Deputation/i
   * @returns {Promise<import('@playwright/test').Locator>}
   */
  async openSectionAndClickAdd(sectionSelector, sectionTitleRegex, addButtonRegex) {
    const section = this.page.locator(sectionSelector);
    await section.waitFor({ state: 'visible', timeout: 20000 });

    const headerBtn = section.getByRole('button', { name: sectionTitleRegex }).first();
    await headerBtn.scrollIntoViewIfNeeded();
    if ((await headerBtn.getAttribute('aria-expanded')) !== 'true') {
      await headerBtn.click();
      await this.page.waitForTimeout(300);
    }

    const addBtn = section.getByRole('button', { name: addButtonRegex }).first();
    await addBtn.waitFor({ state: 'visible', timeout: 10000 });
    await addBtn.scrollIntoViewIfNeeded();
    await addBtn.click();

    const dialog = this.page.locator('[role="dialog"][data-open]').last();
    await dialog.getByRole('button', { name: 'Save', exact: true }).waitFor({ state: 'visible', timeout: 10000 });
    return dialog;
  }

  /**
   * Opens a custom dropdown inside an Add/Edit modal and chooses the desired option,
   * falling back to the first selectable item if the preferred label is unavailable.
   * @param {import('@playwright/test').Locator} dialog
   * @param {import('@playwright/test').Locator} trigger
   * @param {string} preferredOption
   */
  async selectModalDropdown(dialog, trigger, preferredOption) {
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await this.page.waitForTimeout(300);

    const triggerId = await trigger.getAttribute('id');
    const candidates = dialog
      .getByRole('button', { name: preferredOption, exact: false })
      .or(this.page.getByRole('button', { name: preferredOption, exact: false }))
      .or(this.page.getByRole('option', { name: preferredOption, exact: false }));

    const count = await candidates.count();
    for (let i = 0; i < count; i++) {
      const option = candidates.nth(i);
      const optId = await option.getAttribute('id');
      if ((!triggerId || optId !== triggerId) && (await option.isVisible())) {
        await option.click();
        await this.page.waitForTimeout(250);
        return;
      }
    }

    // Fallback to first selectable option in dropdown list
    const fallbackOptions = dialog.locator('ul li button, ul button, [role="listbox"] [role="option"]');
    const fallbackCount = await fallbackOptions.count();
    for (let i = 0; i < fallbackCount; i++) {
      const option = fallbackOptions.nth(i);
      const text = (await option.innerText() || '').trim();
      if (text && !/^select\b/i.test(text) && (await option.isVisible())) {
        await option.click();
        await this.page.waitForTimeout(250);
        return;
      }
    }

    throw new Error(`Could not select dropdown option "${preferredOption}"`);
  }

  /**
   * Clicks Save inside the modal and waits until the modal submits and closes.
   * @param {import('@playwright/test').Locator} dialog
   */
  async saveAndVerifyClosed(dialog) {
    const saveBtn = dialog.getByRole('button', { name: 'Save', exact: true });
    await this.page.waitForTimeout(500);
    await saveBtn.click();
    await expect(saveBtn).toBeHidden({ timeout: 25000 });
    await this.page.waitForTimeout(400);
  }

  /**
   * Signs out from the portal and verifies redirect to the login page.
   */
  async signOut() {
    const userMenuBtn = this.page.locator('button[id^="headlessui-menu-button-"]').first();
    if (await userMenuBtn.isVisible().catch(() => false)) {
      await userMenuBtn.click();
      const signOutMenuItem = this.page.getByRole('menuitem', { name: /Sign out/i }).first();
      await signOutMenuItem.waitFor({ state: 'visible', timeout: 5000 });
      await signOutMenuItem.click();
    } else {
      const sidebarSignOut = this.page.getByRole('button', { name: /Sign out/i }).first();
      if (await sidebarSignOut.isVisible().catch(() => false)) {
        await sidebarSignOut.click();
      }
    }
    await expect(this.page).toHaveURL(/.*login.*/, { timeout: 15000 });
  }
}
