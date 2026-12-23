import { GBP, fmtDateFull, fmtMonth, signedPct } from './format.js';

const describe = {
  first: c => `first buy at ${GBP.format(c.price)}`,
  none: () => 'no buy',
  flat: c => `no change, paid ${GBP.format(c.price)}`,
  green: c => `${signedPct(c.pct)}, paid ${GBP.format(c.price)}`,
  red: c => `${signedPct(c.pct)}, paid ${GBP.format(c.price)}`,
};

// Row 1 holds the month names and column 1 the weekday names, so days start at 2.
const area = (row, week) => `grid-area:${row}/${week + 2}`;

export function dayGridHtml({ weeks, cells, months }) {
  const weekdays = [['Mon', 2], ['Wed', 4], ['Fri', 6]]
    .map(([name, row]) => `<span class="weekday" style="grid-area:${row}/1">${name}</span>`).join('');
  const monthLabels = months
    .map(m => `<span class="month" style="${area(1, m.week)}">${fmtMonth(m.date)}</span>`).join('');
  const blocks = cells
    .map(c => `<i class="${c.kind}" style="${area(c.weekday + 2, c.week)}" title="${fmtDateFull(c.date)}: ${describe[c.kind](c)}"></i>`).join('');
  return `
    <div class="day-grid-scroll">
      <div class="day-grid" style="--weeks:${weeks}" role="img" aria-label="Grid of green and red days, one column per week">${weekdays}${monthLabels}${blocks}</div>
    </div>`;
}
