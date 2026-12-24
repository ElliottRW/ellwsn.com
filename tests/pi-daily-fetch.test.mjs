import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const HEADER = 'date,quantity,price,amount\n';
const DAY1 = '2026-01-05,0.2,100,20.00\n';
const DAY2 = '2026-01-06,0.1,200,20.00\n';
const DAY2_ORDER = {
  order: { ticker: 'VUAGl_EQ', side: 'BUY', status: 'FILLED', value: 20, filledValue: 20 },
  fill: { type: 'TRADE', filledAt: '2026-01-06T08:05:00Z', quantity: 0.1, price: 200 },
};

// Git without the developer's own settings, such as commit signing.
const env = {
  PATH: process.env.PATH, HOME: tmpdir(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();

// A stand-in for GitHub (a bare repo), the Pi's clone of it, and a fake Trading 212.
async function setUp(t, orders) {
  const root = mkdtempSync(join(tmpdir(), 'pi-daily-fetch-'));
  const github = join(root, 'github.git');
  const pi = join(root, 'pi');
  git(root, 'init', '--quiet', '--bare', '--initial-branch=main', github);
  git(root, 'clone', '--quiet', github, pi);
  git(pi, 'switch', '--quiet', '-C', 'main');
  for (const dir of ['pi', 'scripts']) cpSync(join(REPO, dir), join(pi, dir), { recursive: true });
  mkdirSync(join(pi, 'data'));
  writeFileSync(join(pi, 'data/purchases.csv'), HEADER + DAY1);
  git(pi, 'add', '.');
  git(pi, 'commit', '--quiet', '-m', 'Start');
  git(pi, 'push', '--quiet', '-u', 'origin', 'main');

  const server = createServer((_req, res) => res.end(JSON.stringify({ items: orders, nextPagePath: null })));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(root, { recursive: true, force: true }); });

  return {
    root, github, pi,
    csv: () => git(github, 'show', 'main:data/purchases.csv') + '\n',
    commits: () => git(github, 'log', '--format=%s', 'main').split('\n'),
    run: (extra = {}) => new Promise(resolve => {
      const keys = { T212_API_KEY: 'test-key', T212_API_SECRET: 'test-secret' };
      const url = `http://127.0.0.1:${server.address().port}`;
      execFile(join(pi, 'pi/daily-fetch.sh'), { env: { ...env, ...keys, T212_BASE_URL: url, ...extra } },
        (error, stdout, stderr) => resolve({ ok: !error, stdout, stderr }));
    }),
  };
}

test('commits and pushes a new purchase', async t => {
  const { run, csv, commits } = await setUp(t, [DAY2_ORDER]);
  const result = await run();
  assert.ok(result.ok, result.stderr);
  assert.equal(csv(), HEADER + DAY1 + DAY2);
  assert.match(commits()[0], /^Add Trading 212 purchases for \d{4}-\d\d-\d\d$/);
  assert.equal(commits().length, 2);
});

test('commits nothing when there is no new purchase', async t => {
  const { run, csv, commits } = await setUp(t, []);
  const result = await run();
  assert.ok(result.ok, result.stderr);
  assert.equal(csv(), HEADER + DAY1);
  assert.deepEqual(commits(), ['Start']);
});

test('pushes a purchase left behind by an earlier failed push', async t => {
  const { run, csv, github } = await setUp(t, [DAY2_ORDER]);
  const hook = join(github, 'hooks/pre-receive');
  writeFileSync(hook, '#!/bin/sh\nexit 1\n');
  chmodSync(hook, 0o755);
  assert.equal((await run()).ok, false);
  assert.equal(csv(), HEADER + DAY1);

  rmSync(hook);
  const retry = await run();
  assert.ok(retry.ok, retry.stderr);
  assert.equal(csv(), HEADER + DAY1 + DAY2);
});

test('keeps changes pushed from another computer', async t => {
  const { run, csv, commits, root, github } = await setUp(t, [DAY2_ORDER]);
  const mac = join(root, 'mac');
  git(root, 'clone', '--quiet', github, mac);
  writeFileSync(join(mac, 'index.html'), 'New page');
  git(mac, 'add', '.');
  git(mac, 'commit', '--quiet', '-m', 'Edit the page');
  git(mac, 'push', '--quiet');

  const result = await run();
  assert.ok(result.ok, result.stderr);
  assert.equal(csv(), HEADER + DAY1 + DAY2);
  assert.deepEqual(commits().slice(1), ['Edit the page', 'Start']);
});

test('recovers when the last run stopped before committing', async t => {
  const { run, csv, pi } = await setUp(t, [DAY2_ORDER]);
  writeFileSync(join(pi, 'data/purchases.csv'), HEADER + '2026-01-0');
  const result = await run();
  assert.ok(result.ok, result.stderr);
  assert.equal(csv(), HEADER + DAY1 + DAY2);
});

test('fails without the API key, leaving GitHub alone', async t => {
  const { run, commits } = await setUp(t, [DAY2_ORDER]);
  const result = await run({ T212_API_KEY: '' });
  assert.equal(result.ok, false);
  assert.match(result.stderr, /Set T212_API_KEY and T212_API_SECRET/);
  assert.deepEqual(commits(), ['Start']);
});
