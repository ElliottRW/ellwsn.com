// Works out where each day sits in the GitHub-style grid: one column per week,
// one row per weekday.

const DAY_MS = 24 * 60 * 60 * 1000;

// Count in UTC so a clock change can't shift a date onto the wrong day.
const toDayNumber = iso => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
const toIso = dayNumber => new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
const weekdayOf = dayNumber => (new Date(dayNumber * DAY_MS).getUTCDay() + 6) % 7; // Monday is 0

function kindOf(purchase, move) {
  if (!purchase) return 'none';
  if (!move) return 'first';
  if (move.pct > 0) return 'green';
  return move.pct < 0 ? 'red' : 'flat';
}

export function dayGrid(purchases, moves) {
  const purchaseOn = new Map(purchases.map(p => [p.date, p]));
  const moveOn = new Map(moves.map(m => [m.date, m]));
  const first = toDayNumber(purchases[0].date);
  const last = toDayNumber(purchases[purchases.length - 1].date);
  const firstMonday = first - weekdayOf(first);
  const weeks = Math.floor((last - firstMonday) / 7) + 1;

  const cells = [];
  for (let day = first; day <= last; day++) {
    const date = toIso(day);
    const weekday = weekdayOf(day);
    const purchase = purchaseOn.get(date);
    // The market's shut at weekends, so an empty one isn't a missed day.
    if (!purchase && weekday > 4) continue;
    const move = moveOn.get(date);
    cells.push({
      date, weekday, week: Math.floor((day - firstMonday) / 7),
      kind: kindOf(purchase, move), price: purchase?.price, pct: move?.pct,
    });
  }

  const months = [];
  for (let week = 0; week < weeks; week++) {
    const date = toIso(firstMonday + week * 7);
    if (week === 0 || date.slice(0, 7) !== toIso(firstMonday + (week - 1) * 7).slice(0, 7)) months.push({ week, date });
  }

  return { weeks, cells, months };
}
