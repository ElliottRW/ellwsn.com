export const GBP = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
export const GBP0 = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

export function fmtDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function fmtDateFull(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fmtMonth(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' });
}

export function fmtTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function niceMax(v) {
  if (v <= 0) return 10;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const norm = v / mag;
  let step;
  if (norm <= 1) step = 1;
  else if (norm <= 2) step = 2;
  else if (norm <= 5) step = 5;
  else step = 10;
  return step * mag;
}

// Compare in pennies, matching what's actually displayed, so sub-penny noise
// from a receipt's rounded quantity can't turn a level amount into an up or down.
export const inPence = pounds => Math.round(pounds * 100);

// The colour class and arrow for an amount that's up, down or level.
export function trend(pounds) {
  const pence = inPence(pounds);
  if (pence > 0) return { cls: 'up', arrow: '▲ ' };
  if (pence < 0) return { cls: 'down', arrow: '▼ ' };
  return { cls: '', arrow: '' };
}

export const signed = (n, text) => (n < 0 ? '−' : '+') + text;
export const signedPct = pct => signed(pct, `${Math.abs(pct).toFixed(1)}%`);
