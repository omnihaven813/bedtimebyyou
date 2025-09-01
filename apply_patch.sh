#!/usr/bin/env bash
set -euo pipefail

# Usage: run from your project root (where the "bedtimebyyou" folder lives)
echo "Applying BedtimeByYou patch..."
PATCH_ROOT="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(pwd)"

# Copy files
rsync -av --ignore-existing "$PATCH_ROOT/bedtimebyyou/" "$PROJECT_ROOT/bedtimebyyou/"

# Overwrite to ensure update
rsync -av "$PATCH_ROOT/bedtimebyyou/" "$PROJECT_ROOT/bedtimebyyou/"

echo "Patch applied. Restart your server."
