const { test, expect } = require('@playwright/test');
const { openApp, button, answerQuestion } = require('./helpers');

test('questions answered wrongly last time come back until they are right', async ({ page }) => {
  await openApp(page, {
    at: '/#practice',
    quiz: { v: 1, answers: { physq01: [0, 1, 0], physq02: [1, 1, 1], dosiq01: [0, 2, 1] }, history: [], log: {} },
  });
  const mistakes = button(page, 'Review mistakes');
  await expect(mistakes).toContainText('2 questions you got wrong last time.');
  await mistakes.click();
  await expect(page.getByText('Review mistakes · 1 of 2')).toBeVisible();
  const first = await answerQuestion(page, true);
  await button(page, 'Next').click();
  const second = await answerQuestion(page, false);
  expect([first.id, second.id].sort()).toEqual(['dosiq01', 'physq01']);
  await button(page, 'See results').click();
  await button(page, 'Done').click();
  await expect(mistakes).toContainText('1 question you got wrong last time.');

  await page.reload();
  await mistakes.click();
  expect((await answerQuestion(page, true)).id).toBe(second.id);
  await button(page, 'See results').click();
  await button(page, 'Done').click();
  await expect(mistakes).toBeDisabled();
});
