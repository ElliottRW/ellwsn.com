# Agent log

## 2026-12-23 10:51 - Add stats section to the portfolio page
- What changed: New "The stats so far" card showing green/red/flat days, highest and lowest price paid, biggest rise and drop, longest runs, furthest up and down, days and buys in profit, and what the total would be worth if invested all at once on day 1, the cheapest day or the priciest day. The history table's up/down rule moved into a shared helper in format.js.
- Why: Elliott asked for more stats on the challenge.
- Files: index.html, css/components.css, js/stats.js, js/stats-view.js, js/format.js, js/main.js, js/table.js, tests/stats.test.mjs, tests/stats-view.test.mjs, tests/main.test.mjs, data/README.md, AGENT_LOG.md
- Tests run and results: node --test with coverage, 21 passed, 0 failed. Line coverage is 100% on stats.js, stats-view.js and table.js, and the lines changed in format.js and main.js are covered. 65.02% overall, because older code (mostly chart.js) had no tests. No build step in this project.
- Dev test steps and result: Ran the site locally in a browser. With the real data, every figure matched a separate Python calculation. Checked desktop and 375px wide layouts, with no sideways overflow. Swapped in test data for a live price (values updated), a single purchase (stats that don't exist yet are left out) and no purchases (card stays hidden). No console errors. All passed.
- Assumptions or open issues: Green and red days compare each purchase price with the previous one, not the market's daily close, as the data has one price per day. The what-ifs assume the full amount was available on that day.
