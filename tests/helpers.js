// Shared helpers: a fixed clock, seeded progress, and ways to find things as a user would.
// Changes to this file need the user's approval (see .claude/hooks).
const { expect } = require('@playwright/test');

const DAY_MS = 864e5;
const NOON = Date.UTC(2026, 0, 15, 12); // Thursday 15 January 2026, 12:00 (tests run in UTC)

/** Day number of the fixed "today", as the app stores it. */
const TODAY = Math.floor(NOON / DAY_MS);

/** A saved card: gap between reviews in days, and when it is due relative to today. */
const card = (gap, dueIn, { ease = 2.5, reviews = 3, lapses = 0 } = {}) => [gap, ease, TODAY + dueIn, reviews, lapses];

/** Saved progress from cards keyed by card id (phys01, dosi02...) and a log keyed by days ago. */
const progress = (cards, answersByDaysAgo = {}) => ({
  v: 1,
  cards,
  daily: { day: -1, new: 0, rev: 0, done: 0, extra: 0 },
  log: Object.fromEntries(Object.entries(answersByDaysAgo).map(([ago, n]) => [TODAY - ago, n])),
});

/**
 * Open the app at the fixed date. Seeds are written once, before the app first
 * starts, so whatever the app saves afterwards survives reloads.
 */
async function openApp(page, { settings, progress: saved, quiz, at = '/#cards' } = {}) {
  const entries = [];
  if (quiz) entries.push(['mpsg:quiz', quiz]);
  if (saved) entries.push(['mpsg:progress', saved]);
  // One topic at a time, basics first, so tests know which cards come up:
  // phys01, phys02, phys03...
  if (settings) entries.push(['mpsg:settings', { order: 'topic', ...settings }]);
  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', 'yes');
    for (const [key, value] of seed) localStorage.setItem(key, JSON.stringify(value));
  }, entries);
  await page.clock.setFixedTime(NOON);
  await page.goto(at);
}

/** Come back `days` days after the fixed date. */
async function returnAfter(page, days) {
  await page.clock.setFixedTime(NOON + days * DAY_MS);
  await page.reload();
}

const button = (page, name) => page.getByRole('button', { name });
const showAnswer = (page) => button(page, 'Show answer').click();
/** The rating buttons read like "Good 25 d 3": label, next gap, shortcut key. */
const rating = (page, name) => button(page, new RegExp(`^${name}\\b`));

async function rate(page, name) {
  await showAnswer(page);
  await rating(page, name).click();
}

/** What the back of the current card says. */
const expectAnswer = (page, text) => expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();

/** The practice question on screen, and its right answer, from the app's own data. */
async function currentQuestion(page) {
  const QUESTIONS = await page.evaluate(async () => (await import(new URL('data/questions.js', location.href))).QUESTIONS);
  const plain = (text) => text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const shown = (await page.getByRole('article').getByRole('heading').innerText()).trim();
  const same = (a, b) => a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
  const [id, , choices, correct, why] = QUESTIONS.find(([, text]) => same(plain(text), shown));
  return { id, choices: choices.map(plain), correct, why: plain(why), same };
}

/** Answer the question on screen, rightly or wrongly, and return it. */
async function answerQuestion(page, right) {
  const q = await currentQuestion(page);
  const wanted = q.choices[right ? q.correct : (q.correct + 1) % q.choices.length];
  const buttons = page.getByRole('article').getByRole('button');
  const texts = await buttons.allInnerTexts();
  await buttons.nth(texts.findIndex((text) => q.same(text.trim().slice(1), wanted))).click(); // after its letter
  return q;
}

/** The New / Learning / Review counters above the card. */
async function expectCounters(page, counters) {
  for (const [name, n] of Object.entries(counters)) {
    await expect(page.getByRole('listitem').filter({ hasText: new RegExp(`^${n} ${name}$`) })).toBeVisible();
  }
}

/** A labelled number, such as "Day streak". */
const stat = (page, label) => page.locator('dl > div')
  .filter({ has: page.getByRole('term').filter({ hasText: new RegExp(`^${label}$`) }), visible: true })
  .getByRole('definition');

const expectDone = (page) => expect(page.getByRole('heading', { name: 'All done for today' })).toBeVisible();

module.exports = {
  TODAY, card, progress, openApp, returnAfter, button, showAnswer, rating, rate, expectAnswer, answerQuestion, expectCounters, stat, expectDone,
};
