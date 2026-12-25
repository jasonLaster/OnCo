#!/usr/bin/env bash
# From the repo root, after convex:materialize. Refuse a reused output directory.
set -euo pipefail
out=${1:?supply a fresh output directory}
mkdir "$out"
for pass in inputs repeat; do
  node_modules/.bin/tsx scripts/certificate/export-v2.ts "$out/$pass"
  node_modules/.bin/tsx scripts/certificate/refutation/export.ts "$out/refutation-$pass.json"
done
diff -qr "$out/inputs" "$out/repeat"
cmp "$out/refutation-inputs.json" "$out/refutation-repeat.json"
echo 'Both exports are byte-identical.'
python3 -I scripts/certificate/checker2/check.py "$out/inputs" --json "$out/checker.json"
