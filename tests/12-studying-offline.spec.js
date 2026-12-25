const { test, expect } = require('@playwright/test');
const { openApp, button, rate, expectCounters, answerQuestion } = require('./helpers');

test.use({ serviceWorkers: 'allow' });

test('after one visit cards and questions work without a network', async ({ page, context }) => {
  await openApp(page, { settings: { newPerDay: 3 } });
  await page.evaluate(() => navigator.serviceWorker.ready); // the offline copy is saved
  await context.setOffline(true);
  await page.reload();
  await rate(page, 'Good');
  await page.reload();
  await expectCounters(page, { New: 2 });
  await page.getByRole('link', { name: 'Practice' }).click();
  await button(page, 'Quick 10').click();
  await answerQuestion(page, false);
  await expect(page.getByText(/^Not quite/)).toBeVisible();
});
