import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statsHtml } from '../js/stats-view.js';
import { computeStats } from '../js/stats.js';
import { summarizePortfolio } from '../js/portfolio.js';

// Renders £20 buys at the given prices and returns the text a visitor would read.
const pageText = prices => {
  const purchases = prices.map((price, i) => ({
    date: `2026-01-0${i + 1}`, price, amount: 20, quantity: 20 / price,
  }));
  const summary = summarizePortfolio(purchases, null);
  return statsHtml(computeStats(purchases, summary), summary)
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
};

test('shows green and red days with their share of all days', () => {
  const text = pageText([100, 110, 120, 130, 100]);
  assert.match(text, /3 green days \(75%\)/);
  assert.match(text, /1 red day \(25%\)/);
  assert.doesNotMatch(text, /flat/);
});

test('mentions flat days only when there are some', () => {
  assert.match(pageText([100, 110, 110]), /1 flat day \(50%\)/);
});

test('shows the price extremes, biggest moves, runs and profit stats with dates', () => {
  const text = pageText([100, 110, 99]);
  assert.match(text, /Highest price paid £110\.00 2 Jan 2026/);
  assert.match(text, /Lowest price paid £99\.00 3 Jan 2026/);
  assert.match(text, /Biggest rise \+10\.0% 2 Jan 2026/);
  assert.match(text, /Biggest drop −10\.0% 3 Jan 2026/);
  assert.match(text, /Longest green run 1 day /);
  assert.match(text, /Longest red run 1 day /);
  assert.match(text, /Days in profit 1 of 3/);
  assert.match(text, /Buys in profit 0 of 3/);
  assert.match(text, /Furthest up \+£2\.00 2 Jan 2026/);
  assert.match(text, /Furthest down −£2\.20 3 Jan 2026/);
});

test('leaves out stats that have nothing to show yet', () => {
  const text = pageText([100]);
  assert.match(text, /Highest price paid £100\.00/);
  assert.doesNotMatch(text, /green day|red day|Biggest|Longest|Furthest/);
});

test('compares £20 a day with putting it all in on one day', () => {
  const text = pageText([80, 125, 100]);
  assert.match(text, /£20 a day \(what I did\) £61\.00/);
  assert.match(text, /All £60\.00 on day 1 1 Jan 2026 at £80\.00 £75\.00 ▲ £14\.00/);
  assert.match(text, /All on the cheapest day 1 Jan 2026 at £80\.00 £75\.00 ▲ £14\.00/);
  assert.match(text, /All on the priciest day 2 Jan 2026 at £125\.00 £48\.00 ▼ £13\.00/);
});

test('shows no arrow when a what-if comes out level', () => {
  assert.doesNotMatch(pageText([100, 100]), /▲|▼/);
});
