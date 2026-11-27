# KARMASRI Service Details Batch Tile Updater

A robust Playwright automation suite designed to iterate through Service Details tiles in the KARMASRI portal (`https://qaaas.cdipd.in`), automatically selecting **only "Not Saved" tiles**, **preserving existing field values**, setting **Order Date to 21-03-2006**, and updating empty fields.

---

## Key Features

1. **Selective Tile Editing ("Not Saved" Only)**:
   - Scans all tiles dynamically in the Service Details accordion (e.g. 32 tiles).
   - Skips all tiles already marked as **"Saved"** without opening their edit modal.
   - Selects and clicks the edit button **only for tiles marked "Not Saved"**.

2. **Preserve Existing Field Values & Set Order Date**:
   - Inside the edit modal:
     - **Ministry/Department**: If an option is already chosen, keeps it; otherwise selects `Civil Aviation` (or fallback).
     - **Office**: If already chosen, keeps it; otherwise selects `Additional Director General` (or fallback).
     - **Grade**: If already chosen, keeps it; otherwise selects `CS Grade` (or fallback).
     - **Level**: If already chosen, keeps it; otherwise selects `Level 14` (or fallback).
     - **Posting Type**: If already chosen, keeps it; otherwise selects `newPoType` (or fallback).
     - **Phone Number**: If already contains a valid 10-digit number, keeps it; otherwise generates & fills a random 10-digit number.
     - **Order Date**: Explicitly sets to **`21-03-2006`** (`2006-03-21` in HTML5 format) on all edited tiles to comply with date range constraints.
     - **Other Details**: If text already exists, keeps it; otherwise fills default sample text.
     - **Order Number**: If order number exists, keeps it; otherwise generates & fills a random alphanumeric order number (`ORD...`).

3. **Error Handling & Modal Recovery**:
   - If an error occurs on any tile, the suite attempts to close the modal safely and continues with subsequent tiles.
   - Comprehensive summary printed upon completion (total discovered, skipped saved, updated, and failed).

4. **Clean Sign Out**:
   - Opens the profile dropdown, clicks **"Sign out"**, and verifies redirection back to `/login/`.

---

## Project Structure

```
karmasriNew_ASP/
├── tests/
│   ├── helpers/
│   │   └── utils.js                       # Field check & fill helpers, dropdown handlers, random generators
│   └── service-details-update.spec.js     # Main batch update test suite
├── playwright.config.js                   # Playwright configuration (20 min timeout, Chromium)
├── package.json                           # NPM scripts & dependencies
└── README.md                              # Documentation
```

---

## How to Run

### 1. Process All Remaining "Not Saved" Tiles (Headless Mode)
```bash
npm test
```

### 2. Run with Browser Visible (Headed Mode)
Watch the automation detect statuses, preserve fields, and update live in the browser:
```bash
npm run test:headed
```

### 3. Limit to N Tile Updates (e.g. Test with 2 or 5 updates)
In PowerShell:
```powershell
$env:MAX_TILES="2"; npm test
```

### 4. Custom Credentials or URL (Optional)
In PowerShell:
```powershell
$env:LOGIN_EMAIL="abhijith.s+100@duk.ac.in"
$env:LOGIN_PASSWORD="Test@123"
$env:BASE_URL="https://qaaas.cdipd.in"
npm test
```

### 5. View Test Report
```bash
npm run test:report
```
