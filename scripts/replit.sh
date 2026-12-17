#!/bin/sh
# One entry point. Production assets always target the authenticated, same-origin API.
set -eu
cd "$(dirname "$0")/.."
case "${1:-}" in
  build)
    export NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_MONOLITH_RUNTIME=production
    unset NEXT_PUBLIC_API_URL
    npm ci --include=dev --no-audit --no-fund
    uv sync --project apps/api --frozen --no-dev
    npm run build
    ;;
  preflight|check|start|worker)
    cd apps/api
    exec .venv/bin/python -m monolith.launch "$@"
    ;;
  *)
    echo 'Usage: npm run replit -- build|preflight|check|start|worker' >&2
    exit 2
    ;;
esac
