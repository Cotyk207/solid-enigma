/**
 * Дымовой тест интерфейса: играется настоящая партия в headless-браузере.
 * Запуск: npm run test:ui (нужен установленный Playwright Chromium).
 */
import { chromium, type Page } from 'playwright-core';

const URL = process.env.GAME_URL ?? 'http://localhost:5173/';
const EXEC = process.env.CHROME_PATH;

async function waitInteractive(page: Page) {
  await page
    .waitForFunction(
      () =>
        !!document.querySelector('.choice:not([disabled]), .duel-btn:not([disabled]), .council .choice:not([disabled]), .ending-title'),
      { timeout: 10000 }
    )
    .catch(() => {});
}

async function main() {
  const browser = await chromium.launch({
    executablePath: EXEC,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--single-process', '--no-zygote', '--disable-gpu', '--mute-audio'],
  });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/AudioContext|ERR_CONNECTION|favicon/.test(m.text())) errors.push(m.text());
  });

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });

  const checks: [string, boolean][] = [];
  checks.push(['титульный экран', !!(await page.$('.title-mark'))]);

  await page.click('text=Новая игра');
  await page.waitForTimeout(700);
  checks.push(['началась партия', !!(await page.$('.scene-title'))]);

  const trail: string[] = [];
  for (let step = 0; step < 120; step++) {
    if (await page.$('.ending-title')) break;
    const t = await page.textContent('.scene-title h2').catch(() => null);
    if (t && trail[trail.length - 1] !== t) trail.push(t);
    await waitInteractive(page);

    if (await page.$('.duel-btn')) {
      const n = await page.$$eval('.duel-pip', (p) => p.length);
      for (let r = 0; r < n; r++) {
        await page
          .waitForFunction(() => {
            const b = document.querySelector('.duel-btn');
            return b && !b.hasAttribute('disabled');
          }, { timeout: 8000 })
          .catch(() => {});
        await page.click('.duel-btn >> nth=0', { timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(1750);
      }
      continue;
    }
    if (await page.$('.council .choice')) {
      for (let k = 0; k < 6; k++) {
        const c = await page.$('.council .choice:not(.locked):not([disabled])');
        if (!c) break;
        await c.click({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(520);
        if (!(await page.$('.council'))) break;
      }
      await page.waitForTimeout(800);
      continue;
    }
    const choice = await page.$('.choice:not(.locked):not([disabled])');
    if (choice) {
      await choice.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(500);
      continue;
    }
    const story = await page.$('.story');
    if (story) {
      await story.click();
      await page.waitForTimeout(450);
      continue;
    }
    break;
  }

  await page.waitForTimeout(600);
  checks.push(['дошли до финала', !!(await page.$('.ending-title'))]);
  checks.push(['сцен пройдено ≥ 25', trail.length >= 25]);
  checks.push(['автосохранение записано', !!(await page.evaluate(() => localStorage.getItem('ln.state.v3')))]);
  checks.push(['нет ошибок в консоли', errors.length === 0]);

  await browser.close();

  let ok = true;
  for (const [name, pass] of checks) {
    console.log(`${pass ? '  ✓' : '  ✗'} ${name}`);
    if (!pass) ok = false;
  }
  console.log(`\nСцен в партии: ${trail.length}`);
  if (errors.length) console.log('Ошибки:', errors.slice(0, 5).join('\n'));
  if (!ok) process.exitCode = 1;
}

void main();
