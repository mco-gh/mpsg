const { test, expect } = require('@playwright/test');
const { openApp, button, rate, rating, expectCounters, stat, expectDone } = require('./helpers');

test('a new student goes from Today through the day\'s cards', async ({ page }) => {
  await openApp(page, { at: '/' }); // nothing saved: a genuine first visit with default settings
  await expect(page.getByRole('heading', { name: 'Good afternoon' })).toBeVisible();
  await expect(page.getByText('15 new — about 5 min.')).toBeVisible();
  await page.getByRole('link', { name: 'Start studying' }).click();
  await expectCounters(page, { New: 15, Learning: 0, Review: 0 });
  await expect(rating(page, 'Good')).toBeHidden();
  await rate(page, 'Easy'); // back in 4 days, so not due tomorrow
  for (let i = 0; i < 14; i++) await rate(page, 'Good');

  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('15');
  await expect(stat(page, 'Day streak')).toHaveText('1');
  await expect(stat(page, 'Due tomorrow')).toHaveText('29'); // 14 reviews + 15 new cards
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByText('All 15 done for today. Great work!')).toBeVisible();
  await page.getByRole('link', { name: 'Cards', exact: true }).click();
  await button(page, 'Learn 15 more new cards').click();
  await expectCounters(page, { New: 15 });
});
