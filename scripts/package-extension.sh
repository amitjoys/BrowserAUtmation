#!/bin/bash

# Package the browser extension for distribution
# This script creates a ZIP file of the extension ready for installation

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
EXTENSION_DIR="$PROJECT_ROOT/browser-extension"
OUTPUT_DIR="$PROJECT_ROOT/frontend/public/downloads"
OUTPUT_FILE="$OUTPUT_DIR/browser-extension.zip"

echo "📦 Packaging Smart Web Helper Extension..."

# Create output directory if it doesn't exist
mkdir -p "$OUTPUT_DIR"

# Remove old package if exists
rm -f "$OUTPUT_FILE"

# Create ZIP file
cd "$PROJECT_ROOT"
zip -r "$OUTPUT_FILE" browser-extension/ \
  -x "browser-extension/.git/*" \
  -x "browser-extension/node_modules/*" \
  -x "browser-extension/.DS_Store" \
  -x "browser-extension/.*"

# Get file size
FILE_SIZE=$(du -h "$OUTPUT_FILE" | cut -f1)

echo "✅ Extension packaged successfully!"
echo "📍 Location: $OUTPUT_FILE"
echo "📊 Size: $FILE_SIZE"
echo ""
echo "The extension can now be downloaded from:"
echo "https://your-domain.com/downloads/browser-extension.zip"
