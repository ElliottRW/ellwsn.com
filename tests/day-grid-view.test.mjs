import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayGridHtml } from '../js/day-grid-view.js';
import { statsHtml } from '../js/stats-view.js';
import { computeStats } from '../js/stats.js';
import { summarizePortfolio } from '../js/portfolio.js';

const purchases = [['2026-01-29', 100], ['2026-01-30', 110], ['2026-02-03', 99], ['2026-02-04', 99]]
  .map(([date, price]) => ({ date, price, amount: 20, quantity: 20 / price }));
const summary = summarizePortfolio(purchases, null);
const stats = computeStats(purchases, summary);
const blocks = html => [...html.matchAll(/<i class="(\w+)" style="([^"]+)" title="([^"]+)">/g)].map(m => m.slice(1));

test('draws one coloured block per day, saying what happened on hover', () => {
  assert.deepEqual(blocks(dayGridHtml(stats.grid)), [
    ['first', 'grid-area:5/2', '29 Jan 2026: first buy at £100.00'],
    ['green', 'grid-area:6/2', '30 Jan 2026: +10.0%, paid £110.00'],
    ['none', 'grid-area:2/3', '2 Feb 2026: no buy'],
    ['red', 'grid-area:3/3', '3 Feb 2026: −10.0%, paid £99.00'],
    ['flat', 'grid-area:4/3', '4 Feb 2026: no change, paid £99.00'],
  ]);
});

test('labels the months along the top', () => {
  const months = [...dayGridHtml(stats.grid).matchAll(/class="month" style="([^"]+)">(\w+)</g)].map(m => m.slice(1));
  assert.deepEqual(months, [['grid-area:1/2', 'Jan'], ['grid-area:1/3', 'Feb']]);
});

test('appears in the stats section once there are days to compare', () => {
  assert.equal(blocks(statsHtml(stats, summary)).length, 5);
  const one = purchases.slice(0, 1);
  const oneSummary = summarizePortfolio(one, null);
  assert.equal(blocks(statsHtml(computeStats(one, oneSummary), oneSummary)).length, 0);
});
