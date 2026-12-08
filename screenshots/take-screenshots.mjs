import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('../frontend/node_modules/playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const APP_URL = process.env.APP_URL || 'http://localhost:5173/';

const wait = (page) => page.waitForTimeout(2500);

async function openPage(browser, viewport, mobile = false) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(APP_URL, { waitUntil: 'networkidle', timeout: 90000 });
  await wait(page);
  return { context, page };
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(here, name), fullPage: true });
  console.log(name);
}

async function selectTool(page, label) {
  const tiles = page.locator('.ink-tile');
  const count = await tiles.count();
  for (let i = 0; i < count; i += 1) {
    const text = (await tiles.nth(i).innerText()).replace(/\s+/g, ' ');
    if (text.includes(label)) {
      await tiles.nth(i).click();
      await page.waitForTimeout(900);
      return;
    }
  }
  throw new Error('tool not found: ' + label);
}

async function openSettings(page) {
  await page.locator('.ink-settings-toggle').click();
  await page.locator('.ink-drawer').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EDGE });
  try {
    {
      const { context, page } = await openPage(browser, { width: 1440, height: 900 });
      await shot(page, 'desktop-home.png');
      await selectTool(page, '追新论文');
      await wait(page);
      await shot(page, 'desktop-literature.png');
      await selectTool(page, '验公式');
      await page.locator('.ink-textarea--mono').fill('\\frac{-b + \\sqrt{b^2 - 4ac}}{2a}');
      await page.waitForTimeout(800);
      await shot(page, 'desktop-formula.png');
      await openSettings(page);
      await shot(page, 'desktop-settings.png');
      await context.close();
    }
    {
      const { context, page } = await openPage(browser, { width: 768, height: 1024 }, true);
      await shot(page, 'tablet-home.png');
      await context.close();
    }
    {
      const { context, page } = await openPage(browser, { width: 390, height: 844 }, true);
      await shot(page, 'mobile-home.png');
      await openSettings(page);
      await shot(page, 'mobile-settings.png');
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
