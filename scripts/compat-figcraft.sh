#!/bin/bash
# Runs the compatibility check (scripts/compat-check.mjs) against one FigCraft release:
# downloads its figcraft-cli (checked against the release's sha256sums.txt) and the
# example files at the same tag. Needs `npm run build` first.
#
# Usage: scripts/compat-figcraft.sh <version> <report.md>
set -euo pipefail

version="$1"
report="$2"
repo="https://github.com/storytold/figcraft"
asset="figcraft-$version-linux-x86_64.tar.gz"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

curl -fsSL --retry 3 -o "$work/$asset" "$repo/releases/download/v$version/$asset"
curl -fsSL --retry 3 -o "$work/sha256sums.txt" "$repo/releases/download/v$version/sha256sums.txt"
awk -v f="$asset" '$2 == f' "$work/sha256sums.txt" > "$work/check.txt"
[ -s "$work/check.txt" ] || { echo "$asset is not listed in sha256sums.txt" >&2; exit 2; }
(cd "$work" && sha256sum --check --status check.txt) || { echo "checksum mismatch for $asset" >&2; exit 2; }

mkdir -p "$work/x"
tar -xzf "$work/$asset" -C "$work/x"
cli="$(find "$work/x" -type f -path '*/bin/figcraft-cli' | head -n 1)"
[ -n "$cli" ] || { echo "figcraft-cli was not found in $asset" >&2; exit 2; }
chmod +x "$cli"

git -c advice.detachedHead=false clone --quiet --depth 1 --branch "v$version" "$repo" "$work/src"
node "$(dirname "$0")/compat-check.mjs" "$cli" "$work/src/examples" "$report"
