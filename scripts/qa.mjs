import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.QA_URL || 'http://127.0.0.1:4174';
const OUT = process.env.QA_OUT || 'qa-shots';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const errors = [];

async function newPage(viewport, mobile = false) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[console] ${msg.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`));
  return page;
}

async function overflowInfo(page) {
  return page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
  }));
}

const results = {};

// ---------- Mobile smoke ----------
{
  const page = await newPage({ width: 390, height: 844 }, true);
  await page.goto(`${BASE}/?demo=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.welcome-hero');
  await page.screenshot({ path: `${OUT}/mobile-welcome.png` });
  results.mobileWelcome = await overflowInfo(page);

  await page.locator('.pick-card', { hasText: 'Анна Морозова' }).click();
  await page.waitForSelector('.home-hero');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/mobile-home.png` });
  results.mobileHome = await overflowInfo(page);

  await page.evaluate(() => document.querySelector('.home-main')?.scrollIntoView());
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/mobile-goals.png` });

  await page.evaluate(() => { window.location.hash = '#/stadium'; });
  await page.waitForSelector('.stadium-track');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/mobile-stadium.png` });
  results.mobileStadium = await overflowInfo(page);

  await page.evaluate(() => { window.location.hash = '#/feed'; });
  await page.waitForSelector('.update-card');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/mobile-feed.png` });
  results.mobileFeed = await overflowInfo(page);

  await page.evaluate(() => { window.location.hash = '#/profile/demo-person-02'; });
  await page.waitForSelector('.profile-hero');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/mobile-profile.png` });
  results.mobileProfile = await overflowInfo(page);

  await page.evaluate(() => { window.location.hash = '#/admin'; });
  await page.waitForSelector('.admin-auth__card');
  await page.screenshot({ path: `${OUT}/mobile-admin-login.png` });
  results.mobileAdminLogin = await overflowInfo(page);

  await page.fill('input[type=email]', 'admin@zabeg.local');
  await page.fill('input[type=password]', 'admin');
  await page.click('button[type=submit]');
  await page.waitForSelector('.admin-stat-grid');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/mobile-admin.png` });
  results.mobileAdmin = await overflowInfo(page);
  await page.context().close();
}

// ---------- Desktop smoke ----------
{
  const page = await newPage({ width: 1440, height: 1000 }, false);
  await page.goto(`${BASE}/?demo=1`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.welcome-hero');
  await page.screenshot({ path: `${OUT}/desktop-welcome.png` });
  results.desktopWelcome = await overflowInfo(page);

  await page.locator('.pick-card', { hasText: 'Анна Морозова' }).click();
  await page.waitForSelector('.home-hero');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/desktop-home.png` });
  results.desktopHome = await overflowInfo(page);

  await page.evaluate(() => { window.location.hash = '#/stadium'; });
  await page.waitForSelector('.stadium-track');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/desktop-stadium.png` });
  results.desktopStadium = await overflowInfo(page);

  // Проверка сценария: отметить прогресс и увидеть отчёт в ленте
  await page.evaluate(() => { window.location.hash = '#/'; });
  await page.waitForSelector('.goal-card');
  await page.locator('.goal-card', { hasText: 'Прочитать 6 книг' }).locator('button', { hasText: 'Отметить прогресс' }).click();
  await page.waitForSelector('.report-form');
  await page.locator('.report-form__value-input').fill('6');
  await page.locator('.report-form textarea').fill('Дочитала шестую книгу — цель закрыта!');
  await page.screenshot({ path: `${OUT}/desktop-report-modal.png` });
  await page.locator('.report-form button[type=submit]').click();
  await page.waitForSelector('.report-form', { state: 'detached' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/desktop-home-after-report.png` });
  results.afterReport = await page.evaluate(() => ({
    completed: document.querySelectorAll('.goal-card--done').length,
    toast: document.querySelector('.toast')?.textContent || '',
  }));

  // Реакция на чужой отчёт
  await page.evaluate(() => { window.location.hash = '#/feed'; });
  await page.waitForSelector('.update-card');
  const firstForeign = page.locator('.update-card').filter({ hasNotText: 'Анна Морозова' }).first();
  const btn = firstForeign.locator('.reaction-btn').first();
  const before = await btn.textContent();
  await btn.click();
  await page.waitForTimeout(500);
  const after = await btn.textContent();
  results.reaction = { before: before?.trim(), after: after?.trim() };

  await page.context().close();
}

await browser.close();
console.log(JSON.stringify({ results, errors }, null, 2));
if (errors.length > 0) process.exitCode = 1;
