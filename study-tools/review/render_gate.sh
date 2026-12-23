#!/bin/bash
# Run the render gate under the shared one-Chrome-at-a-time lock. Usage: render_gate.sh [siteDir] [outDir]
L=${RENDER_LOCK:-${TMPDIR:-/tmp}/ewf-render.lock}
until shlock -f "$L" -p $$ 2>/dev/null; do sleep 3; done
trap 'rm -f "$L"' EXIT
node "$(dirname "$0")/render_gate.js" "$@"
