import { GBP, fmtDateFull, trend } from './format.js';

const days = n => `${n} day${n === 1 ? '' : 's'}`;
const signed = (n, text) => (n < 0 ? '−' : '+') + text;
const signedPct = pct => signed(pct, `${Math.abs(pct).toFixed(1)}%`);
const signedGbp = pounds => signed(pounds, GBP.format(Math.abs(pounds)));

function daySplit({ green, red, flat }) {
  const total = green + red + flat;
  if (total === 0) return '';
  const parts = [['green', green], ['red', red], ['flat', flat]].filter(([, n]) => n > 0);
  const bars = parts.map(([name, n]) => `<i class="${name}" style="flex-grow:${n}"></i>`).join('');
  const labels = parts.map(([name, n]) =>
    `<span><i class="${name}"></i><b>${n}</b> ${name} day${n === 1 ? '' : 's'} (${Math.round((n / total) * 100)}%)</span>`).join('');
  return `<div class="day-split" aria-hidden="true">${bars}</div><div class="day-split-labels">${labels}</div>`;
}

const tile = (label, value, note = '') => `
  <div class="stat">
    <div class="label">${label}</div>
    <div class="value">${value}</div>
    <div class="note">${note}</div>
  </div>`;

// Some stats don't exist yet early on (no drop until the price first falls),
// so those tiles are left out rather than shown blank.
const datedTile = (label, item, format) => (item ? tile(label, format(item), fmtDateFull(item.date)) : '');
const runTile = (label, length) => (length > 0 ? tile(label, days(length), 'in a row') : '');

function whatIfRow(label, { date, price, value, difference }) {
  const { cls, arrow } = trend(difference);
  return `
    <tr>
      <td>${label}<small>${fmtDateFull(date)} at ${GBP.format(price)}</small></td>
      <td>${GBP.format(value)}</td>
      <td class="worth-now ${cls}">${arrow}${GBP.format(Math.abs(difference))}</td>
    </tr>`;
}

export function statsHtml(stats, { totalInvested, currentValue }) {
  const { days: split, runs, whatIf, daysInProfit, buysInProfit } = stats;
  const price = p => GBP.format(p.price);
  const pct = m => signedPct(m.pct);
  const gain = g => signedGbp(g.gain);

  return `
    ${daySplit(split)}
    <div class="stat-grid">
      ${datedTile('Highest price paid', stats.highest, price)}
      ${datedTile('Lowest price paid', stats.lowest, price)}
      ${datedTile('Biggest rise', stats.biggestRise, pct)}
      ${datedTile('Biggest drop', stats.biggestDrop, pct)}
      ${runTile('Longest green run', runs.green)}
      ${runTile('Longest red run', runs.red)}
      ${datedTile('Furthest up', stats.bestGain, gain)}
      ${datedTile('Furthest down', stats.worstGain, gain)}
      ${tile('Days in profit', `${daysInProfit.count} of ${daysInProfit.total}`, 'whole pot')}
      ${tile('Buys in profit', `${buysInProfit.count} of ${buysInProfit.total}`, 'at the latest price')}
    </div>
    <h3>What if I'd put it all in at once?</h3>
    <div class="table-scroll">
      <table class="what-if">
        <thead><tr><th>Plan</th><th>Worth now</th><th>Vs mine</th></tr></thead>
        <tbody>
          <tr><td>£20 a day (what I did)</td><td>${GBP.format(currentValue)}</td><td>–</td></tr>
          ${whatIfRow(`All ${GBP.format(totalInvested)} on day 1`, whatIf.dayOne)}
          ${whatIfRow('All on the cheapest day', whatIf.lowest)}
          ${whatIfRow('All on the priciest day', whatIf.highest)}
        </tbody>
      </table>
    </div>`;
}
