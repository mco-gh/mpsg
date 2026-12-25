const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('a search finds notes, formulas, nuclides and cards', async ({ page }) => {
  await openApp(page, { at: '/#guide' });
  const search = page.getByRole('searchbox', { name: 'Search the guide' });
  await search.fill('compton scattered energy');
  await expect(page.getByRole('heading', { name: /^Flashcards \(\d+\)$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Write the Compton formula for the energy of the scattered photon.' }).click();
  const card = page.getByRole('dialog').filter({ visible: true });
  await expect(card).toContainText('hν′ = hν / [1 + α(1 − cos θ)]');
  await expect(card).toContainText('Not seen yet');
  await card.getByRole('button', { name: 'Close' }).click();

  await search.fill('f-18');
  await expect(page.getByRole('table').getByRole('rowheader', { name: 'F-18' })).toBeVisible();
  await search.fill('zebra');
  await expect(page.getByText('Nothing matches “zebra”.')).toBeVisible();

  await page.getByRole('radio', { name: 'Nuclides' }).check(); // browsing clears the search
  await expect(search).toHaveValue('');
  await expect.poll(() => page.getByRole('table').getByRole('row').count()).toBeGreaterThan(10);
});

test('a topic\'s notes lead to its cards', async ({ page }) => {
  await openApp(page, { at: '/#guide' });
  await page.getByText('Brachytherapy', { exact: true }).click();
  await page.getByRole('button', { name: 'Study these cards' }).filter({ visible: true }).click();
  await expect(page.getByRole('radio', { name: 'Brachy' })).toBeChecked();
});
