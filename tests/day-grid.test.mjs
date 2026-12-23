import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayGrid } from '../js/day-grid.js';
import { computeStats } from '../js/stats.js';
import { summarizePortfolio } from '../js/portfolio.js';

const buys = pairs => pairs.map(([date, price]) => ({ date, price, amount: 20, quantity: 20 / price }));
const gridFor = pairs => {
  const purchases = buys(pairs);
  return computeStats(purchases, summarizePortfolio(purchases, null)).grid;
};
const summary = cells => cells.map(c => [c.date, c.week, c.weekday, c.kind]);

test('places each buy by week and weekday, coloured by its move', () => {
  // 1 Jan 2026 is a Thursday, so the grid starts partway down the first week.
  const { weeks, cells } = gridFor([['2026-01-01', 100], ['2026-01-02', 110], ['2026-01-05', 105], ['2026-01-06', 105]]);
  assert.equal(weeks, 2);
  assert.deepEqual(summary(cells), [
    ['2026-01-01', 0, 3, 'first'],
    ['2026-01-02', 0, 4, 'green'],
    ['2026-01-05', 1, 0, 'red'],
    ['2026-01-06', 1, 1, 'flat'],
  ]);
});

test('leaves a gap for a weekday without a buy, but not for weekends', () => {
  const { cells } = gridFor([['2026-01-01', 100], ['2026-01-06', 110]]);
  assert.deepEqual(cells.map(c => [c.date, c.kind]), [
    ['2026-01-01', 'first'], ['2026-01-02', 'none'], ['2026-01-05', 'none'], ['2026-01-06', 'green'],
  ]);
});

test('still shows a buy logged on a weekend', () => {
  const { cells } = gridFor([['2026-01-02', 100], ['2026-01-03', 90]]);
  assert.deepEqual(summary(cells), [['2026-01-02', 0, 4, 'first'], ['2026-01-03', 0, 5, 'red']]);
});

test('labels the first week and each week that starts in a new month', () => {
  const { months } = gridFor([['2026-01-19', 100], ['2026-02-10', 100]]);
  assert.deepEqual(months, [{ week: 0, date: '2026-01-19' }, { week: 2, date: '2026-02-02' }]);
});

test('keeps days on the right weekday when the clocks change', () => {
  const { cells } = gridFor([['2026-03-27', 100], ['2026-03-30', 110], ['2026-10-26', 120]]);
  assert.deepEqual(summary(cells).slice(0, 2), [['2026-03-27', 0, 4, 'first'], ['2026-03-30', 1, 0, 'green']]);
  assert.deepEqual(summary(cells).at(-1), ['2026-10-26', 31, 0, 'green']);
});
