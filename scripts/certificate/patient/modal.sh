#!/usr/bin/env bash
# Only in the Modal sandbox, with its pre-seeded edition. No hosted materialization.
set -euo pipefail
# Generate client JSON from the pinned volume only. Even a cache miss cannot reach Convex.
node_modules/.bin/tsx -e 'import { materializeSite } from "./packages/convex-mirror/src/site-materialize";
  materializeSite(async () => { throw Error("offline cache miss") }).then(x=>console.log("cached site",x.cached))'
archive=/tmp/lean-4.37.1-linux.tar.zst
curl -fsSL --retry 3 -o "$archive" https://github.com/leanprover/lean4/releases/download/v4.37.1/lean-4.37.1-linux.tar.zst
echo "dd354d8f12414de3ca9c53290c70c38f4272bd6d6c9b659da24fd3438873bea1  $archive" | sha256sum -c -
if command -v zstd; then
  zstd -dc "$archive"
else
  node -e 'require("node:fs").createReadStream(process.argv[1]).pipe(require("node:zlib").createZstdDecompress()).pipe(process.stdout)' "$archive"
fi | tar -xf - -C /tmp
export PATH="/tmp/lean-4.37.1-linux/bin:$PATH"
lean --version
dir=scripts/certificate/patient
lean -c /tmp/patient.c "$dir/Patient.lean" | tee /tmp/proof
if grep -Eq 'sorryAx|uses .sorry.' /tmp/proof; then exit 1; fi
leanc -O2 -o /tmp/check /tmp/patient.c
node_modules/.bin/tsx "$dir/export.ts" --faults > /tmp/faults
if /tmp/check < /tmp/faults > /tmp/fault-results 2>/tmp/failures; then exit 1; fi
cat /tmp/failures
grep -qx '6 mismatches of 6' /tmp/failures
node_modules/.bin/tsx "$dir/export.ts" > /tmp/inputs
/tmp/check < /tmp/inputs > /tmp/results
wc -l /tmp/inputs /tmp/results
if [[ -n "${CHARTS:-}" ]]; then
  node_modules/.bin/tsx "$dir/export.ts" --charts "$CHARTS" > /tmp/chart-inputs
  /tmp/check < /tmp/chart-inputs > /tmp/chart-results
  wc -l /tmp/chart-inputs /tmp/chart-results
fi
if [[ -n "${P1_EVAL:-}" ]]; then
  node_modules/.bin/tsx "$dir/export.ts" --p1-eval "$P1_EVAL" ${P1_OUT:+--out "$P1_OUT"} > /tmp/p1-inputs
  /tmp/check < /tmp/p1-inputs > /tmp/p1-results
  wc -l /tmp/p1-inputs /tmp/p1-results
fi
