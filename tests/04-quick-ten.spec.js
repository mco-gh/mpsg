const { test, expect } = require('@playwright/test');
const { openApp, button, answerQuestion } = require('./helpers');

test('ten questions with instant feedback, then a score', async ({ page }) => {
  await openApp(page, { at: '/' });
  await button(page, 'Quick 10').click();
  await expect(page.getByText('Quick 10 · 1 of 10')).toBeVisible();

  const missed = await answerQuestion(page, false);
  await expect(page.getByText(/^Not quite — the answer is [A-F]\.$/)).toBeVisible();
  await expect(page.getByRole('article')).toContainText(missed.why.slice(0, 20));
  await button(page, 'Next').click();
  for (let i = 2; i <= 10; i++) {
    await expect(page.getByText(`Quick 10 · ${i} of 10`)).toBeVisible();
    await answerQuestion(page, true);
    await button(page, i < 10 ? 'Next' : 'See results').click();
  }

  await expect(page.getByRole('heading', { name: 'Outstanding!' })).toBeVisible();
  await expect(page.getByText('9 of 10 right on Quick 10.')).toBeVisible();
  const review = page.getByRole('region', { name: 'Review', exact: true }).getByRole('listitem');
  await expect(review).toHaveCount(10);
  await expect(review.first()).toContainText('Your answer:'); // mistakes come first, opened
  await button(page, 'Done').click();
  await expect(page.getByRole('region', { name: 'Recent sessions' }).getByRole('listitem')).toHaveText('Jan 15Quick 109/1090%');
});

test('ending early scores only what was answered', async ({ page }) => {
  await openApp(page, { at: '/#practice' });
  await button(page, 'Quick 10').click();
  await answerQuestion(page, true);
  await button(page, 'End').click();
  await page.getByRole('dialog', { name: 'End this session?' }).getByRole('button', { name: 'End and score' }).click();
  await expect(page.getByText('1 of 1 right on Quick 10.')).toBeVisible();
});
