import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats } from '../js/stats.js';
import { summarizePortfolio } from '../js/portfolio.js';

// £20 buys at the given prices on consecutive days from 1 Jan 2026.
const buys = prices => prices.map((price, i) => ({
  date: `2026-01-${String(i + 1).padStart(2, '0')}`, price, amount: 20, quantity: 20 / price,
}));
const statsFor = prices => {
  const purchases = buys(prices);
  return computeStats(purchases, summarizePortfolio(purchases, null));
};

test('counts green, red and flat days against the previous purchase', () => {
  assert.deepEqual(statsFor([100, 110, 105, 105, 120]).days, { green: 2, red: 1, flat: 1 });
});

test('finds the longest green and red runs, with a flat day ending a run', () => {
  assert.deepEqual(statsFor([100, 101, 102, 102, 103, 99, 98, 97, 98]).runs, { green: 2, red: 3 });
});

test('finds the biggest rise and drop with their dates', () => {
  const { biggestRise, biggestDrop } = statsFor([100, 110, 99, 100]);
  assert.equal(biggestRise.date, '2026-01-02');
  assert.equal(biggestRise.pct.toFixed(6), '10.000000');
  assert.equal(biggestDrop.date, '2026-01-03');
  assert.equal(biggestDrop.pct.toFixed(6), '-10.000000');
});

test('has no biggest rise if the price only fell, and no biggest drop if it only rose', () => {
  assert.equal(statsFor([100, 90, 80]).biggestRise, null);
  assert.equal(statsFor([80, 90, 100]).biggestDrop, null);
});

test('finds the highest and lowest price paid, keeping the first date on a tie', () => {
  const { highest, lowest } = statsFor([100, 120, 90, 120, 90]);
  assert.deepEqual([highest.price, highest.date], [120, '2026-01-02']);
  assert.deepEqual([lowest.price, lowest.date], [90, '2026-01-03']);
});

test('works out what the whole pot would be worth if bought at one price', () => {
  // £60 invested, price now 100: holding 20/80 + 20/125 + 20/100 = 0.61 shares, worth £61.
  const { whatIf } = statsFor([80, 125, 100]);
  const round = s => [s.date, s.price, s.value.toFixed(2), s.difference.toFixed(2)];
  assert.deepEqual(round(whatIf.dayOne), ['2026-01-01', 80, '75.00', '14.00']);
  assert.deepEqual(round(whatIf.lowest), ['2026-01-01', 80, '75.00', '14.00']);
  assert.deepEqual(round(whatIf.highest), ['2026-01-02', 125, '48.00', '-13.00']);
});

test('prices the what-ifs at the live price when there is one', () => {
  const purchases = buys([100, 100]);
  const live = { ...summarizePortfolio(purchases, null), currentPrice: 150, currentValue: 60 };
  assert.equal(computeStats(purchases, live).whatIf.dayOne.value, 60);
});

test('counts the days the whole pot was in profit, ignoring sub-penny noise', () => {
  // Pot gain by day: £0, +£2, -£2.18, and day one's rounded receipt is not a profit.
  const purchases = buys([100, 110, 95]);
  purchases[0].quantity += 0.00001;
  assert.deepEqual(computeStats(purchases, summarizePortfolio(purchases, null)).daysInProfit, { count: 1, total: 3 });
});

test('finds when the pot was furthest up and furthest down', () => {
  const { bestGain, worstGain } = statsFor([100, 110, 55]);
  assert.deepEqual([bestGain.date, bestGain.gain.toFixed(2)], ['2026-01-02', '2.00']);
  assert.deepEqual([worstGain.date, worstGain.gain.toFixed(2)], ['2026-01-03', '-19.00']);
});

test('has no furthest up or down when the pot never left break-even', () => {
  const { bestGain, worstGain } = statsFor([100, 100]);
  assert.deepEqual([bestGain, worstGain], [null, null]);
});

test('counts the individual buys worth more now than they cost', () => {
  assert.deepEqual(statsFor([90, 110, 80, 100]).buysInProfit, { count: 2, total: 4 });
});
