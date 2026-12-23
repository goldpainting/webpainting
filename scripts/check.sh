#!/usr/bin/env bash
# Checks that must pass before a change is done. Run from anywhere:
# `bash scripts/check.sh`.
#
# Used by the Stop hook in cloud sessions (.claude/hooks/on-stop.sh) and by CI
# (.github/workflows/check.yml). Works on Ubuntu and in Git Bash from a fresh
# clone, and needs no secrets and no services.
#
# Left to CI because it is slow: `next build` (job "build" in check.yml).
set -uo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1

# CI=true also keeps `npm ci` from touching this machine's git hooks.
export CI="${CI:-true}"
export NEXT_TELEMETRY_DISABLED=1

# Claude's cloud machines start with Node 22 and keep 24 here.
[ -d /opt/node24/bin ] && export PATH="/opt/node24/bin:$PATH"

# The tests are TypeScript that Node runs by itself, which needs 22.18 or newer.
if ! node -e 'process.exit(process.features.typescript ? 0 : 1)' 2>/dev/null; then
  echo "Node 22.18 or newer is required (24 recommended). Found: $(node -v 2>/dev/null || echo none)"
  exit 1
fi

logs="$(mktemp -d)"
trap 'rm -rf "$logs"' EXIT

installed=node_modules/.package-lock.json
if [ ! -f "$installed" ] || [ package-lock.json -nt "$installed" ]; then
  echo "Installing dependencies..."
  if ! npm ci --no-audit --no-fund --loglevel=error >"$logs/install" 2>&1; then
    tail -n 40 "$logs/install"
    echo "Failed: npm ci (no check could run)"
    exit 1
  fi
fi

lint() { npm run --silent lint; }
typecheck() { npm run --silent typecheck; }
acceptance() {
  node --import ./tests/acceptance/setup.ts \
    --test --test-reporter=spec "tests/acceptance/**/*.test.ts"
}

# The checks don't depend on each other, so they run at the same time.
names=(lint typecheck acceptance)
pids=()
for name in "${names[@]}"; do
  "$name" >"$logs/$name" 2>&1 </dev/null &
  pids+=("$!")
done

failed=()
for i in "${!names[@]}"; do
  if wait "${pids[$i]}"; then
    echo "PASS  ${names[$i]}"
  else
    echo "FAIL  ${names[$i]}"
    failed+=("${names[$i]}")
  fi
done

if [ "${#failed[@]}" -eq 0 ]; then
  echo "All checks passed."
  exit 0
fi

# Only the failures are printed, and the list comes last: the Stop hook shows
# Claude the end of this output.
for name in "${failed[@]}"; do
  echo
  echo "--- $name"
  tail -n 60 "$logs/$name"
done
echo
echo "Failed checks:"
printf '  - %s\n' "${failed[@]}"
exit 1
