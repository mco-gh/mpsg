const { test, expect } = require('@playwright/test');
const { card, progress, openApp, button, expectCounters } = require('./helpers');

test('an exam date gives a countdown and a plan', async ({ page }) => {
  await openApp(page, { at: '/' });
  await button(page, 'Set your exam date').click();
  await page.getByLabel('Your first name').fill('Sam');
  await page.getByLabel('Exam date').fill('2026-04-15');
  await button(page, 'Done').click();
  await expect(page.getByRole('heading', { name: 'Good afternoon, Sam' })).toBeVisible();
  await expect(page.getByText('90', { exact: true })).toBeVisible();
  await expect(page.getByText('days to your exam')).toBeVisible();
  // 257 cards at 15 a day take 18 days from 15 January.
  await expect(page.getByText('At 15 new cards a day, you’ll have seen all 257 cards by February 2')).toBeVisible();

  await button(page, 'Settings').click();
  await page.getByLabel('Exam date').fill('2026-01-25'); // too soon for that
  await button(page, 'Done').click();
  await expect(page.getByText(/aim for about \d+ new cards a day/)).toBeVisible();
});

test('a paused topic takes its cards and questions away, and keeps their progress', async ({ page }) => {
  await openApp(page, { settings: { newPerDay: 0 }, progress: progress({ phys01: card(10, 0), dosi01: card(10, 0) }) });
  await expectCounters(page, { Review: 2 });
  await button(page, 'Settings').click();
  await page.getByRole('checkbox', { name: /Dosimetry/ }).uncheck();
  await button(page, 'Done').click();
  await expectCounters(page, { Review: 1 });
  await page.getByRole('link', { name: 'Practice' }).click();
  await expect(page.getByLabel('Topic to drill').getByRole('option', { name: /Dosimetry/ })).toHaveCount(0);

  await button(page, 'Settings').click();
  await page.getByRole('checkbox', { name: /Dosimetry/ }).check();
  await button(page, 'Done').click();
  await page.getByRole('link', { name: 'Cards', exact: true }).click();
  await expectCounters(page, { Review: 2 });
});
