import { test } from 'node:test';
import assert from 'node:assert/strict';

// Just enough of a page for main.js to run: elements are created on first use.
// Animation frames never fire, so the chart itself isn't drawn here.
function fakePage(csv, missing) {
  const elements = new Map();
  const element = key => {
    if (!elements.has(key)) {
      elements.set(key, {
        innerHTML: '', textContent: '', style: {}, hidden: true, scrollLeft: 0, scrollWidth: 500, dataset: {},
        classList: { add() {}, remove() {}, toggle() {} },
        addEventListener() {}, append() {},
        get parentElement() { return element(`${key}:parent`); },
      });
    }
    return elements.get(key);
  };
  globalThis.document = {
    getElementById: element, querySelector: key => (missing.includes(key) ? null : element(key)),
    querySelectorAll: () => [], createElement: () => element('created'),
  };
  globalThis.window = { addEventListener() {} };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.fetch = async path => {
    if (path.endsWith('.json')) throw new Error('no live price');
    if (csv === null) throw new Error('offline');
    return { text: async () => csv };
  };
  return element;
}

let run = 0;
async function loadPage(csv, missing = []) {
  const element = fakePage(csv, missing);
  await import(`../js/main.js?run=${run++}`);
  await new Promise(resolve => setTimeout(resolve, 10));
  return element;
}

const HEADER = 'date,quantity,price,amount\n';

test('fills in and reveals the stats once purchases load', async () => {
  const element = await loadPage(`${HEADER}2026-01-01,0.2,100,20.00\n2026-01-02,0.16,125,20.00\n`);
  assert.equal(element('statsCard').hidden, false);
  assert.match(element('stats').innerHTML, /Highest price paid/);
  assert.match(element('stats').innerHTML, /£125\.00/);
});

test('starts the day grid scrolled to the latest week', async () => {
  const element = await loadPage(`${HEADER}2026-01-01,0.2,100,20.00\n2026-01-02,0.16,125,20.00\n`);
  assert.equal(element('.day-grid-scroll').scrollLeft, 500);
});

test('copes with a single purchase, when there is no day grid yet', async () => {
  const element = await loadPage(`${HEADER}2026-01-01,0.2,100,20.00\n`, ['.day-grid-scroll']);
  assert.match(element('historyBody').innerHTML, /£20\.00/);
});

test('marks each buy in the history as up, down or level', async () => {
  const element = await loadPage(`${HEADER}2026-01-01,0.2,100,20.00\n2026-01-02,0.1,200,20.00\n2026-01-03,0.16,125,20.00\n`);
  const cells = [...element('historyBody').innerHTML.matchAll(/worth-now (\w*)">([^<]+)</g)].map(m => [m[1], m[2]]);
  assert.deepEqual(cells, [['', '£20.00'], ['down', '▼ £12.50'], ['up', '▲ £25.00']]);
});

test('keeps the stats hidden when there are no purchases', async () => {
  const element = await loadPage(HEADER);
  assert.equal(element('statsCard').hidden, true);
});

test('keeps the stats hidden when the purchases fail to load', async () => {
  const element = await loadPage(null);
  assert.equal(element('statsCard').hidden, true);
});
