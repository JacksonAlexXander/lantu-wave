#!/usr/bin/env bash
set -euo pipefail
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add -- web/live.json ops/waiting.json
if ! git diff --cached --quiet; then
  stamp="$(python -c 'import datetime as dt,json; print(dt.datetime.fromtimestamp(json.load(open("web/live.json"))["issued"]/1000,dt.timezone.utc).strftime("%Y-%m-%d %H UTC"))')"
  git commit -qm "Record 24 h forecast and delayed buoy checks for $stamp"
  git push origin HEAD:main
fi

