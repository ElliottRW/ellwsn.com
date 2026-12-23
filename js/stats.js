// Pure stats computation, kept apart from rendering like portfolio.js.

import { inPence } from './format.js';
import { dayGrid } from './day-grid.js';

// There's one price per purchase day, so a "day" here is the move from the
// previous purchase price, not the market's own open-to-close move.
function dailyMoves(purchases) {
  return purchases.slice(1).map((p, i) => ({
    date: p.date,
    pct: (p.price / purchases[i].price - 1) * 100,
  }));
}

function longestRun(moves, test) {
  let best = 0, current = 0;
  for (const m of moves) {
    current = test(m.pct) ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return best;
}

// The first item with the highest score, or null for an empty list.
const topBy = (items, score) =>
  items.reduce((best, item) => (best === null || score(item) > score(best) ? item : best), null);

const isGreen = pct => pct > 0;
const isRed = pct => pct < 0;

export function computeStats(purchases, { points, totalInvested, currentPrice, currentValue }) {
  const moves = dailyMoves(purchases);
  const count = test => moves.filter(m => test(m.pct)).length;

  const highest = topBy(purchases, p => p.price);
  const lowest = topBy(purchases, p => -p.price);

  const gains = points.map(p => ({ date: p.date, gain: p.value - p.invested }));
  const upDays = gains.filter(g => inPence(g.gain) > 0);
  const downDays = gains.filter(g => inPence(g.gain) < 0);
  const buysUp = purchases.filter(p => inPence(p.quantity * currentPrice - p.amount) > 0);

  // The same total invested, but all of it spent at one day's price.
  const allInOn = ({ date, price }) => {
    const value = (totalInvested / price) * currentPrice;
    return { date, price, value, difference: value - currentValue };
  };

  return {
    days: { green: count(isGreen), red: count(isRed), flat: count(pct => pct === 0) },
    grid: dayGrid(purchases, moves),
    runs: { green: longestRun(moves, isGreen), red: longestRun(moves, isRed) },
    biggestRise: topBy(moves.filter(m => isGreen(m.pct)), m => m.pct),
    biggestDrop: topBy(moves.filter(m => isRed(m.pct)), m => -m.pct),
    highest,
    lowest,
    daysInProfit: { count: upDays.length, total: gains.length },
    bestGain: topBy(upDays, g => g.gain),
    worstGain: topBy(downDays, g => -g.gain),
    buysInProfit: { count: buysUp.length, total: purchases.length },
    whatIf: { dayOne: allInOn(purchases[0]), lowest: allInOn(lowest), highest: allInOn(highest) },
  };
}
