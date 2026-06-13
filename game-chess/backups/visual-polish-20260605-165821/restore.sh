#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PROJECT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/../.." && pwd)

cp "$SCRIPT_DIR/src/app/App.tsx" "$PROJECT_DIR/src/app/App.tsx"
cp "$SCRIPT_DIR/src/styles/globals.css" "$PROJECT_DIR/src/styles/globals.css"
cp "$SCRIPT_DIR/README.md" "$PROJECT_DIR/README.md"

echo "Restored visual-polish-20260605-165821 backup."
