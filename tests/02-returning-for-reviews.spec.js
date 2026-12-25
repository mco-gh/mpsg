const { test, expect } = require('@playwright/test');
const {
  card, progress, openApp, returnAfter, button, showAnswer, rating, rate, expectAnswer, expectCounters, stat, expectDone,
} = require('./helpers');

test('due cards come up, and the rating decides when they come back', async ({ page }) => {
  await openApp(page, {
    settings: { newPerDay: 0 },
    progress: progress({ phys02: card(10, 0), phys03: card(10, 0), phys04: card(40, 40) }),
  });
  await expectCounters(page, { New: 0, Learning: 0, Review: 2 });
  await showAnswer(page);
  await expectAnswer(page, 'Pair production: 1.022 MeV');
  await expect(rating(page, 'Hard')).toContainText('12 d');
  await expect(rating(page, 'Good')).toContainText('25 d');
  await rating(page, 'Good').click();
  await rate(page, 'Hard');
  await expectDone(page);
  await page.reload();
  await expectDone(page);
  await expect(stat(page, 'Studied today')).toHaveText('2');

  // 12 days later only the "Hard" card is due; the "Good" one follows on day 25.
  await returnAfter(page, 11);
  await expectDone(page);
  await returnAfter(page, 12);
  await expectCounters(page, { Review: 1 });
  await showAnswer(page);
  await expectAnswer(page, 'About 30 keV to about 25 MeV.');
  await rating(page, 'Easy').click();
  await returnAfter(page, 25);
  await expectCounters(page, { Review: 1 });
  await showAnswer(page);
  await expectAnswer(page, 'Pair production: 1.022 MeV');
});

test('the daily limits cap new cards and reviews', async ({ page }) => {
  const due = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`phys${String(i + 1).padStart(2, '0')}`, card(10, 0)]));
  await openApp(page, { settings: { newPerDay: 0 }, progress: progress(due) });
  await expectCounters(page, { New: 0, Review: 12 });
  await button(page, 'Settings').click();
  await page.getByLabel('New cards per day').fill('3');
  await page.getByLabel('Maximum reviews per day').fill('10');
  await button(page, 'Done').click();
  await expectCounters(page, { New: 3, Review: 10 });
  await rate(page, 'Good'); // a new card, then a review
  await rate(page, 'Good');
  await page.reload();
  await expectCounters(page, { New: 2, Review: 9 });
});
