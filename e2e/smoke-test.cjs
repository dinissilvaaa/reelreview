// Browser smoke test. The app must be running with the demo data.
// APP_URL picks the address to test (default http://localhost:8080).

const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const APP_URL = (process.env.APP_URL || 'http://localhost:8080').replace(/\/$/, '');
const SCREENSHOTS_DIR = process.env.SCREENSHOTS_DIR || '';
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@reelreview.com', password: process.env.ADMIN_PASSWORD || 'Admin123!' };

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
].filter(Boolean);

let passed = 0;

/** Prints a green tick and counts the check. */
function ok(message) {
  passed += 1;
  console.log(`  ✔ ${message}`);
}

/** Throws (failing the test) when the condition is false. */
function expect(condition, message) {
  if (!condition) throw new Error(`Expectation failed: ${message}`);
  ok(message);
}

/** Clicks the first <button> whose visible text is exactly `text`. */
async function clickButton(page, text) {
  await page.evaluate((label) => {
    const button = [...document.querySelectorAll('button')].find((element) => element.textContent.trim() === label);
    if (!button) throw new Error(`Button "${label}" not found`);
    button.click();
  }, text);
}

/**
 * Waits until FILTERED browse results are on screen: the results section is not
 * loading (aria-busy="false") and already shows the "Clear filters" button,
 * which only appears once a search/genre filter has been applied.
 */
async function waitForFilteredResults(page) {
  await page.waitForFunction(() => {
    const section = document.querySelector('section[aria-busy]');
    return section !== null && section.getAttribute('aria-busy') === 'false' && section.textContent.includes('Clear filters');
  });
}

/** Saves a screenshot when SCREENSHOTS_DIR is set. */
async function snap(page, name) {
  if (!SCREENSHOTS_DIR) return;
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, `${name}.png`), fullPage: true });
}

async function main() {
  const executablePath = BROWSER_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!executablePath) throw new Error('No Chrome/Edge found. Set CHROME_PATH to your browser executable.');

  console.log(`Testing ${APP_URL} with ${executablePath}\n`);
  const browser = await puppeteer.launch({ executablePath, headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('dialog', (dialog) => dialog.accept());
  await page.setViewport({ width: 1366, height: 900 });

  try {
    console.log('Browse & search');
    await page.goto(`${APP_URL}/`, { waitUntil: 'networkidle0' });
    const cardCount = await page.$$eval('a[href^="/movies/"]', (cards) => cards.length);
    expect(cardCount > 0, `home page shows ${cardCount} movie cards`);
    await snap(page, 'home');

    await clickButton(page, 'Sci-Fi');
    await page.waitForFunction(() => location.search.includes('genre=Sci-Fi'));
    await waitForFilteredResults(page);
    const pressed = await page.$eval('button[aria-pressed="true"]', (chip) => chip.textContent);
    expect(pressed === 'Sci-Fi', 'genre filter updates the URL and highlights the "Sci-Fi" chip');

    await page.goto(`${APP_URL}/`, { waitUntil: 'networkidle0' });
    await page.type('#movie-search', 'nolan');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.search.includes('search=nolan'));
    await waitForFilteredResults(page);
    const titles = await page.$$eval('a[href^="/movies/"] h3', (headings) => headings.map((heading) => heading.textContent));
    expect(titles.includes('Inception'), `search "nolan" finds: ${titles.join(', ')}`);

    console.log('Movie details');
    await page.click('a[href^="/movies/"]');
    await page.waitForSelector('#reviews-title');
    const movieTitle = await page.$eval('h1', (heading) => heading.textContent);
    expect(Boolean(movieTitle), `details page opens for "${movieTitle}"`);

    console.log('Authentication');
    await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle0' });
    await page.click('button[type="submit"]');
    const fieldErrors = await page.$$eval('.field-error', (errors) => errors.length);
    expect(fieldErrors === 2, 'empty login form shows 2 validation errors');
    await page.type('#email', ADMIN.email);
    await page.type('#password', 'definitely-wrong');
    await page.click('button[type="submit"]');
    await page.waitForSelector('[role="alert"]');
    expect(true, 'wrong password shows the server error');
    await page.locator('#password').fill(ADMIN.password);
    await page.click('button[type="submit"]');
    await page.waitForSelector('a[href="/admin"]');
    expect(true, 'admin can log in');

    console.log('Admin: create a movie');
    const testTitle = `E2E Test Movie ${Date.now()}`;
    await page.goto(`${APP_URL}/admin`, { waitUntil: 'networkidle0' });
    await clickButton(page, '+ Add movie');
    await page.waitForSelector('#movie-title');
    await page.type('#movie-title', testTitle);
    await page.type('#movie-director', 'Automated Tester');
    await page.type('#movie-releaseYear', '2024');
    await page.type('#movie-description', 'A movie created by the end-to-end smoke test.');
    await clickButton(page, 'Drama');
    await clickButton(page, 'Add movie');
    await page.waitForFunction(() => document.body.textContent.includes('was added to the catalogue'));
    expect(true, 'admin can create a movie');

    console.log('Reviews');
    await page.goto(`${APP_URL}/?search=${encodeURIComponent('E2E Test Movie')}`, { waitUntil: 'networkidle0' });
    await page.click('a[href^="/movies/"]');
    await page.waitForSelector('[role="radiogroup"]');
    await page.click('button[aria-label="4 stars"]');
    await page.type('#review-comment', 'Written by the E2E test.');
    await clickButton(page, 'Publish review');
    await page.waitForFunction(() => document.body.textContent.includes('Your review has been published'));
    const average = await page.$eval('p.text-5xl', (element) => element.textContent);
    expect(average === '4.0', `review published and the average became ${average}`);
    await snap(page, 'movie-details');

    console.log('Admin: delete the test movie');
    await page.goto(`${APP_URL}/admin`, { waitUntil: 'networkidle0' });
    await page.type('#admin-search', 'E2E Test Movie');
    await clickButton(page, 'Search');
    await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll('table tbody tr')];
      return rows.length === 1 && rows[0].textContent.includes('E2E Test Movie');
    });
    await clickButton(page, 'Delete');
    await page.waitForFunction(() => document.body.textContent.includes('was deleted'));
    expect(true, 'admin can delete the movie (and its reviews)');

    console.log('Responsive layout & 404');
    await page.setViewport({ width: 390, height: 844, isMobile: true });
    await page.goto(`${APP_URL}/`, { waitUntil: 'networkidle0' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(!overflow, 'no horizontal scrolling on a 390px wide phone');
    await page.click('button[aria-controls="mobile-menu"]');
    await page.waitForSelector('#mobile-menu');
    expect(true, 'mobile menu opens');
    await page.goto(`${APP_URL}/this-page-does-not-exist`, { waitUntil: 'networkidle0' });
    expect((await page.$eval('main', (main) => main.textContent)).includes('404'), 'unknown routes show the 404 page');

    expect(pageErrors.length === 0, `no JavaScript errors in the page${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);
    console.log(`\nAll ${passed} checks passed`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`\n❌ E2E test failed: ${error.message}`);
  process.exit(1);
});
