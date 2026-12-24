#!/bin/bash
# Adds new Trading 212 purchases to data/purchases.csv and pushes them. systemd runs it on the
# Raspberry Pi every weekday (see README.md here) with T212_API_KEY and T212_API_SECRET set.
set -euo pipefail
cd "$(dirname "$0")/.."

# A run cut off part-way can leave a half-written file, which would stop the pull. The fetch
# below finds anything lost again.
git restore data/purchases.csv
git pull --quiet --rebase origin main
node scripts/fetch-orders.mjs
if ! git diff --quiet -- data/purchases.csv; then
  git commit --quiet -m "Add Trading 212 purchases for $(date +%F)" -- data/purchases.csv
fi
# Run even with nothing new, so a purchase whose push failed last time still goes up.
git push --quiet origin main
