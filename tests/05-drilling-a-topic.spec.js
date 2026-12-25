const { test, expect } = require('@playwright/test');
const { openApp, button, answerQuestion } = require('./helpers');

test('a drill asks every question in one topic', async ({ page }) => {
  await openApp(page, { at: '/#practice' });
  const topics = page.getByLabel('Topic to drill');
  await topics.selectOption({ label: await topics.getByRole('option', { name: /Brachytherapy \(10\)/ }).textContent() });
  await button(page, 'Start').click();
  const asked = new Set();
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`Brachy drill · ${i} of 10`)).toBeVisible();
    asked.add((await answerQuestion(page, true)).id);
    await button(page, i < 10 ? 'Next' : 'See results').click();
  }
  expect(asked.size).toBe(10);
  expect([...asked].every((id) => id.startsWith('brac'))).toBe(true);
  await expect(page.getByText('10 of 10 right on Brachy drill.')).toBeVisible();
});
