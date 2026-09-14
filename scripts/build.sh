#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$ROOT/dist"
npx vite build --outDir "$ROOT/dist"
echo "Build complete: dist/"
