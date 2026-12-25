const { test, expect } = require('@playwright/test');
const { card, progress, openApp, button, rate, showAnswer, rating, expectAnswer, expectCounters, stat, expectDone } = require('./helpers');

const seeded = { settings: { newPerDay: 0 }, progress: progress({ phys02: card(30, 0), phys03: card(10, 0), phys04: card(10, 0) }) };

test('a forgotten card returns in the same session until it is remembered', async ({ page }) => {
  await openApp(page, seeded);
  await rate(page, 'Again');
  await expectCounters(page, { Learning: 1, Review: 2 });
  await page.getByRole('link', { name: 'Progress' }).click();
  await expect(stat(page, 'Cards learned')).toHaveText('2');
  await expect(stat(page, 'Mastered')).toHaveText('0');
  await page.getByRole('link', { name: 'Cards', exact: true }).click();
  await rate(page, 'Good');
  await rate(page, 'Good');
  for (const name of ['Again', 'Good']) {
    await showAnswer(page);
    await expectAnswer(page, 'Pair production: 1.022 MeV');
    await rating(page, name).click();
  }
  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('3');
});

test('undo brings back the card, the counters and the saved progress', async ({ page }) => {
  await openApp(page, seeded);
  await expect(button(page, 'Undo')).toBeHidden();
  await rate(page, 'Again');
  await button(page, 'Undo').click();
  await expectCounters(page, { Learning: 0, Review: 3 });
  await expect(button(page, 'Undo')).toBeHidden();
  await page.reload();
  await expectCounters(page, { Learning: 0, Review: 3 });
  await showAnswer(page);
  await expect(rating(page, 'Good')).toContainText('2.5 mo'); // 30 days × 2.5, as before
});
