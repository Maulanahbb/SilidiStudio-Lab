#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REMOTION_DIR="$(cd "$SCRIPT_DIR/../assets/remotion-project" && pwd)"
cd "$REMOTION_DIR"
exec npx tsx src/pipeline/build-props.ts "$@"
