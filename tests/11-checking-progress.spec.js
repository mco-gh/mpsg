const { test, expect } = require('@playwright/test');
const { TODAY, card, progress, openApp, stat } = require('./helpers');

test('the numbers match the study history', async ({ page }) => {
  await openApp(page, {
    at: '/#progress',
    settings: { topics: ['phys', 'dosi'] },
    progress: progress(
      {
        phys01: card(30, 5), // mastered
        phys02: card(21, 1), // mastered: exactly 3 weeks
        phys03: card(20, 5), // young
        dosi01: card(10, -4), // young, overdue: counts as due today
        dosi02: card(0, 0), // learning, due today
        rbio01: card(10, 1), // young, but its topic is paused: not counted
      },
      { 1: 4, 3: 6, 5: 7 },
    ),
    // Practice counts as study too: it fills day 2 of the streak.
    quiz: { v: 1, answers: { physq01: [1, 3, 2], physq02: [0, 1, 0] }, history: [], log: { [TODAY - 2]: 4 } },
  });
  await expect(stat(page, 'Day streak')).toHaveText('3');
  await expect(stat(page, 'Cards learned')).toHaveText('4');
  await expect(stat(page, 'Mastered')).toHaveText('2');
  await expect(stat(page, 'Questions answered')).toHaveText('4');
  await expect(page.getByText('4 study days and 21 cards and questions in the last 18 weeks.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Flashcard mastery' }).getByRole('listitem')).toHaveText(['Mastered2', 'Young2', 'Learning1', 'Not seen52']);

  const topics = page.getByRole('region', { name: 'By topic' }).filter({ visible: true }).getByRole('listitem');
  await expect(topics.filter({ hasText: 'Radiation physics' })).toContainText('3 / 28');
  await expect(topics.filter({ hasText: 'Radiation physics' })).toContainText('50% of questions right');
  await expect(topics.filter({ hasText: 'Radiobiology' })).toContainText('paused');
  const due = page.getByRole('region', { name: /^Reviews due/ });
  await expect(due.getByRole('listitem', { name: 'Thursday, January 15: 2' })).toBeVisible();
  await expect(due.getByRole('listitem', { name: 'Tuesday, January 20: 2' })).toBeVisible();
});
