#!/bin/bash
# Run the render gate under the shared one-Chrome-at-a-time lock. Usage: render_gate.sh [siteDir] [outDir]
L=${RENDER_LOCK:-/private/tmp/claude-501/s/183532894193/scratchpad/ewf-review/render.lock.shlock}
until shlock -f "$L" -p $$ 2>/dev/null; do sleep 3; done
trap 'rm -f "$L"' EXIT
node "$(dirname "$0")/render_gate.js" "$@"
