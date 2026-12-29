# Agent log

## 2026-12-23 10:51 - Add stats section to the portfolio page
- What changed: New "The stats so far" card showing green/red/flat days, highest and lowest price paid, biggest rise and drop, longest runs, furthest up and down, days and buys in profit, and what the total would be worth if invested all at once on day 1, the cheapest day or the priciest day. The history table's up/down rule moved into a shared helper in format.js.
- Why: Elliott asked for more stats on the challenge.
- Files: index.html, css/components.css, js/stats.js, js/stats-view.js, js/format.js, js/main.js, js/table.js, tests/stats.test.mjs, tests/stats-view.test.mjs, tests/main.test.mjs, data/README.md, AGENT_LOG.md
- Tests run and results: node --test with coverage, 21 passed, 0 failed. Line coverage is 100% on stats.js, stats-view.js and table.js, and the lines changed in format.js and main.js are covered. 65.02% overall, because older code (mostly chart.js) had no tests. No build step in this project.
- Dev test steps and result: Ran the site locally in a browser. With the real data, every figure matched a separate Python calculation. Checked desktop and 375px wide layouts, with no sideways overflow. Swapped in test data for a live price (values updated), a single purchase (stats that don't exist yet are left out) and no purchases (card stays hidden). No console errors. All passed.
- Assumptions or open issues: Green and red days compare each purchase price with the previous one, not the market's daily close, as the data has one price per day. The what-ifs assume the full amount was available on that day.

## 2026-12-23 10:59 - Add GitHub-style day grid to the stats
- What changed: The stats card now has a grid with a column per week and a row per weekday, with a green or red block for each buying day. Flat days are grey, day 1 is an outline and weekdays without a buy are dark. Hovering over a block shows its date, move and price. The signed number helpers moved from stats-view.js to format.js so both views share them.
- Why: Elliott asked for a GitHub-style grid of green and red days.
- Files: css/components.css, js/day-grid.js, js/day-grid-view.js, js/stats.js, js/stats-view.js, js/format.js, js/main.js, tests/day-grid.test.mjs, tests/day-grid-view.test.mjs, tests/main.test.mjs, data/README.md, AGENT_LOG.md
- Tests run and results: node --test with coverage, 31 passed, 0 failed. Line coverage is 100% on day-grid.js, day-grid-view.js, stats.js and stats-view.js, and the changed lines in format.js are covered. The combined report lists line 79 of main.js (the grid scroll) as uncovered, but it is covered when its own test runs alone. 69.86% overall, because older code (mostly chart.js) has few tests. No build step in this project.
- Dev test steps and result: Ran the site locally in a browser. The grid showed 42 green and 49 red blocks, matching the stats, plus day 1 and a gap for the 31 August bank holiday. Checked desktop and 375px wide layouts, and 500 days of made-up data on the phone size, which scrolled to the latest week. Found and fixed two layout faults: blocks pushed to the right on desktop, and a scrollbar over the last column on the phone size. Rechecked both, no console errors.
- Assumptions or open issues: Hover details don't show on touch screens. All green blocks and all red blocks are one shade each, whatever the size of the move.

## 2026-12-24 15:24 - Fetch Trading 212 purchases on the Raspberry Pi
- What changed: New pi/daily-fetch.sh with a systemd service and timer that run the existing fetch on the Pi at 08:30 on weekdays, then commit and push. Unlike the Mac script, it pushes a purchase whose earlier push failed, recovers from a run that was cut off, and retries every 5 minutes, up to 4 tries. pi/README.md has the setup and everyday commands.
- Why: Elliott wants the daily fetch to stop depending on the Mac being on.
- Files: pi/daily-fetch.sh, pi/README.md, pi/systemd/ellwsn-daily-fetch.service, pi/systemd/ellwsn-daily-fetch.timer, tests/pi-daily-fetch.test.mjs, AGENT_LOG.md
- Tests run and results: node --test, 37 passed, 0 failed, on the Mac (Node 26.5.0) and the Pi (Node 24.24.0). Six are new. 69.86% line coverage overall, the same as before. Node can't measure shell scripts, but the new tests run every line of pi/daily-fetch.sh. No build step in this project.
- Dev test steps and result: On the Pi, ran the service file against a pretend Trading 212 and a pretend GitHub. With Trading 212 down it failed and scheduled a retry. With a new buy it added one row and pushed one commit. Run again, it changed nothing. The real GitHub key passed a push dry run. All passed, and the test files were removed.
- Assumptions or open issues: Not yet run with the real Trading 212 key. scripts/run-local.sh and the Mac's launchd job stay until it has been.

## 2026-12-24 15:27 - Retire the Mac's Trading 212 fetch
- What changed: Removed scripts/run-local.sh, as the Raspberry Pi now does the daily fetch. Corrected pi/README.md: the clone's SSH command needs -F none, and the command that sends the key now works in any shell and confirms when it's done.
- Why: The Pi has done a real run, so the Mac no longer needs to be on.
- Files: scripts/run-local.sh (removed), pi/README.md, AGENT_LOG.md
- Tests run and results: node --test, 37 passed, 0 failed. 69.86% line coverage overall, unchanged. No build step in this project.
- Dev test steps and result: Ran the real service on the Pi. The first run failed, because the service's sandbox made SSH refuse the system's config files; fixed with -F none. The next run reached Trading 212 and GitHub and found nothing new, as expected. Added a half-written row to the CSV and ran it again: it recovered. Separately fetched 2026-12-24 into a scratch copy, which matched the Mac's record exactly. The Pi's timer is on, next due 2026-12-25 08:30.
- Assumptions or open issues: The Pi hasn't yet pushed a real purchase, as there was no new one. The Mac's launchd job is unloaded, with its file kept as ~/Library/LaunchAgents/local.ellwsn.fetch-orders.plist.disabled.

## 2026-12-29 08:39 - Add up orders that were filled in parts
- What changed: scripts/fetch-orders.mjs now adds up every fill of an order, and uses the average price if the parts had different prices. Corrected the 2026-12-29 quantity from 0.07535948 to 0.17751496. data/README.md says how to record an order filled in parts.
- Why: Trading 212 filled the 2026-12-29 order in two parts and the script kept only one, so the site showed £8.49 of shares for £20.
- Files: scripts/fetch-orders.mjs, tests/fetch-orders.test.mjs, data/purchases.csv, data/README.md, AGENT_LOG.md
- Tests run and results: node --test with coverage, 41 passed, 0 failed. Four are new, and the first reproduced the bug before the fix. Every changed line is covered. 71.00% line coverage overall, because older code (mostly chart.js) has few tests. No build step in this project.
- Dev test steps and result: In a temporary folder on the Pi, ran the fixed script against the real Trading 212 history, starting from an empty file. All 94 days matched the corrected CSV exactly. Run again on the corrected file, it changed nothing. With a wrong key it failed and left the file alone. Ran the site locally: 29 Dec shows 0.1775 shares worth £20.00, portfolio value £1,924.56, no console errors. All passed.
- Assumptions or open issues: Two separate £20 orders on one day still count as one, the later of the two, as before.
