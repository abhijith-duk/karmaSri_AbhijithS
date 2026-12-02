/**
 * Utility functions for generating random test data and interacting with UI components.
 */

/**
 * Generates a random valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.
 * @returns {string}
 */
export function generateRandomPhone() {
  const startDigits = ['6', '7', '8', '9'];
  const firstDigit = startDigits[Math.floor(Math.random() * startDigits.length)];
  let remaining = '';
  for (let i = 0; i < 9; i++) {
    remaining += Math.floor(Math.random() * 10).toString();
  }
  return `${firstDigit}${remaining}`;
}

/**
 * Generates a random valid date in YYYY-MM-DD format between startYear and endYear.
 * @param {number} [startYear=2018]
 * @param {number} [endYear=2024]
 * @returns {string}
 */
export function generateRandomDate(startYear = 2018, endYear = 2024) {
  const year = startYear + Math.floor(Math.random() * (endYear - startYear + 1));
  const month = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
  const day = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Shifts a YYYY-MM-DD date string by the specified number of days in UTC.
 * @param {string} isoDate
 * @param {number} deltaDays
 * @returns {string|null}
 */
export function shiftIsoDate(isoDate, deltaDays) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!match) return null;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Computes a valid Order Date (YYYY-MM-DD) close to the tile's synced Start Date
 * while strictly respecting any HTML5 min/max constraints on the Order Date input.
 *
 * @param {{ startValue?: string, minDate?: string, maxDate?: string }} params
 * @returns {string}
 */
export function computeOrderDateNearStartDate({ startValue = '', minDate = '', maxDate = '' } = {}) {
  const isIso = (val) => /^\d{4}-\d{2}-\d{2}$/.test((val || '').trim());
  const start = isIso(startValue) ? startValue.trim() : '';
  const min = isIso(minDate) ? minDate.trim() : '';
  const max = isIso(maxDate) ? maxDate.trim() : '';

  const clamp = (candidate) => {
    if (min && max && min > max) {
      return max;
    }
    let res = candidate;
    if (min && res < min) res = min;
    if (max && res > max) res = max;
    return res;
  };

  if (start) {
    const nearStart = shiftIsoDate(start, -1) || start;
    return clamp(nearStart);
  }
  if (max) {
    const nearMax = shiftIsoDate(max, -1) || max;
    return clamp(nearMax);
  }
  if (min) {
    return shiftIsoDate(min, 7) || min;
  }
  return '2020-01-15';
}

/**
 * Generates a random alphanumeric order number (e.g., ORD-7X9K2A).
 * @param {number} [length=8]
 * @returns {string}
 */
export function generateRandomOrderNo(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'ORD';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Helper to interact with custom dropdowns in KARMASRI portal.
 * Opens trigger, looks for preferred option, and falls back to first available option.
 * 
 * @param {import('@playwright/test').Page} page
 * @param {string} triggerId - The ID of the trigger button (e.g. 'ministry_id')
 * @param {string} [preferredName] - Desired option label to select
 */
export async function selectDropdownOption(page, triggerId, preferredName) {
  const trigger = page.locator(`#${triggerId}`);
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await page.waitForTimeout(300);

  let selected = false;

  // 1. Try preferred option if provided
  if (preferredName) {
    const preferredLocator = page.getByRole('button', { name: preferredName, exact: false })
      .or(page.getByRole('option', { name: preferredName, exact: false }))
      .or(page.locator(`li:has-text("${preferredName}"), button:has-text("${preferredName}")`));

    const count = await preferredLocator.count();
    for (let i = 0; i < count; i++) {
      const option = preferredLocator.nth(i);
      const optionId = await option.getAttribute('id');
      if (optionId !== triggerId && await option.isVisible()) {
        const text = (await option.innerText() || '').trim();
        await option.click();
        selected = true;
        console.log(`    [Dropdown #${triggerId}] Selected preferred: "${text}"`);
        break;
      }
    }
  }

  // 2. Fallback to first available option in dropdown list if preferred was not found
  if (!selected) {
    const optionsLocator = page.locator(
      '[role="listbox"] [role="option"], ul[role="listbox"] li, .absolute [role="menuitem"], div.absolute button, ul.absolute li button, ul.absolute li'
    );
    const count = await optionsLocator.count();
    for (let i = 0; i < count; i++) {
      const option = optionsLocator.nth(i);
      const text = (await option.innerText() || '').trim();
      if (text && !text.includes('Select') && !text.includes('Close') && await option.isVisible()) {
        await option.click();
        selected = true;
        console.log(`    [Dropdown #${triggerId}] Selected fallback: "${text}"`);
        break;
      }
    }
  }

  if (!selected) {
    console.warn(`    [Dropdown #${triggerId}] Warning: No option could be selected.`);
  }

  await page.waitForTimeout(250);
}

/**
 * Checks if a dropdown field already has a value selected.
 * If yes, keeps the existing value; if empty or still "Select ...", selects the preferred option.
 * 
 * @param {import('@playwright/test').Page} page
 * @param {string} triggerId - The ID of the trigger button (e.g. 'ministry_id')
 * @param {string} preferredName - Desired option label if empty
 * @param {string} label - Human-readable field label for logging
 */
export async function selectDropdownIfEmpty(page, triggerId, preferredName, label) {
  const trigger = page.locator(`#${triggerId}`);
  if (!(await trigger.isVisible())) {
    return;
  }

  const currentText = (await trigger.innerText() || '').trim();
  if (!(await trigger.isEnabled())) {
    console.log(`  [${label}] Field is disabled/locked, keeping: "${currentText}"`);
    return;
  }

  if (currentText && !currentText.toLowerCase().includes('select')) {
    console.log(`  [${label}] Keeping existing value: "${currentText}"`);
  } else {
    console.log(`  [${label}] Empty/unselected ("${currentText}"), selecting "${preferredName}"...`);
    await selectDropdownOption(page, triggerId, preferredName);
  }
}

/**
 * Checks if an input / textarea field already has a valid value.
 * If yes, keeps the existing value; otherwise fills with generated value.
 * 
 * @param {import('@playwright/test').Page} page
 * @param {string} selector - Selector for input element (e.g. '#phone_no')
 * @param {string} valueToFill - Value to fill if empty
 * @param {string} label - Human-readable field label for logging
 * @param {function(string): boolean} [validator] - Optional function to validate existing content
 */
export async function fillInputIfEmpty(page, selector, valueToFill, label, validator) {
  const input = page.locator(selector);
  if (!(await input.isVisible())) {
    return;
  }

  const currentValue = (await input.inputValue() || '').trim();
  if (!(await input.isEnabled())) {
    console.log(`  [${label}] Field is disabled/locked, keeping: "${currentValue}"`);
    return;
  }

  const isValid = currentValue.length > 0 && (!validator || validator(currentValue));

  if (isValid) {
    console.log(`  [${label}] Keeping existing value: "${currentValue}"`);
  } else {
    console.log(`  [${label}] Empty or invalid ("${currentValue}"), filling: "${valueToFill}"`);
    await input.click();
    await input.fill(valueToFill);
  }
}
