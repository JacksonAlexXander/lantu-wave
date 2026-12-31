#!/usr/bin/env bash
set -euo pipefail
# Only public static assets may enter the Pages artifact.
test "$(git -C engine rev-parse HEAD)" = "$(cat ops/engine.version)" || { echo "::error::Please review the engine revision before publication."; exit 1; }
python -m pip install --disable-pip-version-check --retries 3 --only-binary=:all: -r engine/requirements.txt
mkdir -p engine/web
cp web/stats.json engine/web/
# Keep the previous site live if source checks fail. Never replace data with a mock.
if ! python -B engine/run_forecast.py --output engine/next.json; then
  echo "::warning::First acquisition failed. Retrying once in 50 seconds."
  sleep 50
  python -B engine/run_forecast.py --output engine/next.json
fi
python -B ops/verify.py engine/next.json

