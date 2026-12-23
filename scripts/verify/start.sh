#!/usr/bin/env bash
# Runs the real site with made-up settings and local stand-ins for the email
# server and Gemini, so it needs no secrets and can't write to the company.
#
#   bash scripts/verify/start.sh         dev server on port 3000
#   bash scripts/verify/start.sh build   production build only (used by CI)
#   bash scripts/verify/start.sh start   serves the last build
#
# Stop it with Ctrl+C, or `kill` this script; the site and the stand-ins go too.
# Ports: VERIFY_PORT (3000), VERIFY_SMTP_PORT (5525), VERIFY_GEMINI_PORT (5526).
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
mode="${1:-dev}"

# Next fills in from .env whatever isn't set here, and those values are real.
for file in .env .env.*; do
  if [ -e "$file" ] && [ "$file" != .env.example ]; then
    echo "This folder has $file. Run this from a clone or a worktree without it."
    exit 1
  fi
done

# Same Node as scripts/check.sh on Claude's cloud machines.
[ ! -d /opt/node24/bin ] || export PATH="/opt/node24/bin:$PATH"

# CI=true keeps `npm ci` from touching this machine's git hooks.
export CI="${CI:-true}"
if [ ! -d node_modules/next ]; then
  npm ci --no-audit --no-fund --loglevel=error
fi

port="${VERIFY_PORT:-3000}"
export VERIFY_SMTP_PORT="${VERIFY_SMTP_PORT:-5525}"
export VERIFY_GEMINI_PORT="${VERIFY_GEMINI_PORT:-5526}"

export NEXT_TELEMETRY_DISABLED=1
export SMTP_HOST=127.0.0.1 SMTP_PORT="$VERIFY_SMTP_PORT"
export SMTP_USER=website@example.test PASS=not-a-real-password
export GEMINI_API_KEY=not-a-real-gemini-key
export GOOGLE_GEMINI_BASE_URL="http://127.0.0.1:$VERIFY_GEMINI_PORT"
# No key: /api/google-reviews answers "not configured" instead of calling Google.
export GOOGLE_PLACES_API_KEY=

next=(node node_modules/next/dist/bin/next)

case "$mode" in
  build)
    # Next is called directly so that `kill` reaches it, and npm's own pre-steps
    # (prebuild, predev) are run by hand when package.json has them.
    npm run --silent --if-present prebuild
    exec "${next[@]}" build
    ;;
  dev | start)
    npm run --silent --if-present "pre$mode"
    pids=()
    trap 'kill "${pids[@]}" 2>/dev/null || true' EXIT
    trap 'exit 130' INT TERM
    node scripts/verify/services.ts &
    pids+=("$!")
    # In the background with `wait`, because bash only handles a `kill` once the
    # command in the foreground ends, and the site never does.
    "${next[@]}" "$mode" --port "$port" &
    pids+=("$!")
    wait "$!"
    ;;
  *)
    echo "Unknown mode: $mode (use dev, build or start)"
    exit 1
    ;;
esac
