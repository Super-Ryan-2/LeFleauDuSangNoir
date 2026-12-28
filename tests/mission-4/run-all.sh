#!/usr/bin/env bash
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT" || exit 1
REPORTS="tests/mission-4/reports/current"
mkdir -p "$REPORTS"
: > "$REPORTS/run-all.log"
: > "$REPORTS/syntax.log"
status=0

printf 'Campaign: bash tests/mission-4/run-all.sh\n' | tee -a "$REPORTS/run-all.log"
for file in mission-4-cite-noire/js/*.js tests/mission-4/helpers/*.js tests/mission-4/test-*.js; do
  printf 'node --check %s\n' "$file" >> "$REPORTS/syntax.log"
  if node --check "$file" >> "$REPORTS/syntax.log" 2>&1; then
    printf 'PASS syntax %s\n' "$file" | tee -a "$REPORTS/run-all.log"
  else
    printf 'FAIL syntax %s\n' "$file" | tee -a "$REPORTS/run-all.log"
    status=1
  fi
done

suites=(
  test-core-content.js
  test-combat.js
  test-da.js
  test-entities.js
  test-game.js
  test-input.js
  test-audio.js
  test-world.js
  test-app.js
  test-shell.js
)
for suite in "${suites[@]}"; do
  printf '\n===== node tests/mission-4/%s =====\n' "$suite" | tee -a "$REPORTS/run-all.log"
  if node "tests/mission-4/$suite" 2>&1 | tee "$REPORTS/$suite.log"; then
    printf 'PASS suite %s\n' "$suite" | tee -a "$REPORTS/run-all.log"
  else
    printf 'FAIL suite %s\n' "$suite" | tee -a "$REPORTS/run-all.log"
    status=1
  fi
done

printf '\nCampaign status: %s\n' "$status" | tee -a "$REPORTS/run-all.log"
exit "$status"
