const { test, expect } = require('@playwright/test');
const { openApp, button, answerQuestion } = require('./helpers');

test('a mock exam is timed and scored only at the end', async ({ page }) => {
  await page.clock.install({ time: Date.UTC(2026, 0, 15, 12) });
  await page.goto('/#practice');
  await button(page, 'Mock exam').click();
  await expect(page.getByText('Mock exam · 1 of 40')).toBeVisible();
  await expect(page.getByText(/^(60:00|59:5\d)$/)).toBeVisible();

  await answerQuestion(page, false);
  await expect(page.getByText(/Not quite/)).toBeHidden(); // no feedback yet
  await answerQuestion(page, true); // so an answer can still be changed
  await button(page, 'Next').click();
  await answerQuestion(page, false);

  await page.clock.fastForward('30:00');
  await expect(page.getByText(/^(30:00|29:[45]\d)$/)).toBeVisible();
  await page.clock.fastForward('31:00');
  await expect(page.getByText('Time’s up!')).toBeVisible();
  await expect(page.getByText('1 of 40 right on Mock exam in 6')).toBeVisible(); // the unanswered ones count as wrong
  await expect(page.getByRole('region', { name: 'Review', exact: true }).getByText('No answer')).toHaveCount(38);
});
