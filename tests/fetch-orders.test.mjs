import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../scripts/fetch-orders.mjs', import.meta.url));
const START = 'date,quantity,price,amount\n2026-01-05,0.2,100,20.00\n';

// One line of Trading 212's order history, which has a line per fill, not per order.
const fillOf = (id, quantity, price, time = '08:00:41') => ({
  order: { id, ticker: 'VUAGl_EQ', side: 'BUY', status: 'FILLED', value: 20, filledValue: 20 },
  fill: { type: 'TRADE', filledAt: `2026-01-06T${time}Z`, quantity, price },
});

// Runs the real script against a fake Trading 212 serving these pages, and returns the rows added.
async function rowsAdded(t, ...pages) {
  const dir = mkdtempSync(join(tmpdir(), 'fetch-orders-'));
  const csv = join(dir, 'purchases.csv');
  writeFileSync(csv, START);
  const server = createServer((req, res) => {
    const page = Number(new URL(req.url, 'http://localhost').searchParams.get('page') ?? 0);
    const nextPagePath = page + 1 < pages.length ? `/?page=${page + 1}` : null;
    res.end(JSON.stringify({ items: pages[page], nextPagePath }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dir, { recursive: true, force: true }); });

  const env = {
    ...process.env, T212_API_KEY: 'test-key', T212_API_SECRET: 'test-secret', T212_DUMP: '',
    T212_BASE_URL: `http://127.0.0.1:${server.address().port}`, PURCHASES_CSV: csv,
  };
  await new Promise((resolve, reject) => {
    execFile(process.execPath, [SCRIPT], { env }, error => (error ? reject(error) : resolve()));
  });
  return readFileSync(csv, 'utf8').slice(START.length);
}

test('adds up an order that was filled in parts', async t => {
  const rows = await rowsAdded(t, [fillOf(1, 0.07535948, 112.66, '08:01:02'), fillOf(1, 0.10215548, 112.66)]);
  assert.equal(rows, '2026-01-06,0.17751496,112.66,20.00\n');
});

test('uses the average price paid when the parts had different prices', async t => {
  const rows = await rowsAdded(t, [fillOf(1, 0.05, 100, '08:01:02'), fillOf(1, 0.15, 101)]);
  assert.equal(rows, '2026-01-06,0.2,100.75,20.00\n');
});

test('finds the parts of an order split across two pages', async t => {
  const rows = await rowsAdded(t, [fillOf(1, 0.05, 100, '08:01:02')], [fillOf(1, 0.15, 100)]);
  assert.equal(rows, '2026-01-06,0.2,100,20.00\n');
});

test('does not add a second order from the same day to the first', async t => {
  const rows = await rowsAdded(t, [fillOf(2, 0.2, 100, '09:00:00'), fillOf(1, 0.25, 80)]);
  assert.equal(rows, '2026-01-06,0.2,100,20.00\n');
});
