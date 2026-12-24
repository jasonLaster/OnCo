#!/usr/bin/env bash
# Runs in the Modal sandbox with its pre-seeded edition volume. No hosted Convex queries.
set -euo pipefail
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
dir=scripts/certificate/fragility
lean -c /tmp/fragility.c "$dir/Fragility.lean" | tee /tmp/fragility-proof
if grep -Eq 'sorryAx|uses .sorry.' /tmp/fragility-proof; then exit 1; fi
leanc -O2 -o /tmp/check_fragility /tmp/fragility.c

# 1. Negative controls: all 4 planted faults MUST fail
node_modules/.bin/tsx "$dir/export.ts" --faults > /tmp/fragility-faults
if /tmp/check_fragility < /tmp/fragility-faults > /tmp/fragility-fault-out 2> /tmp/fragility-fault-err; then
  echo "ERROR: planted faults unexpectedly passed!" >&2
  exit 1
fi
cat /tmp/fragility-fault-err
grep -q '^4 mismatches of 4' /tmp/fragility-fault-err

# 2. Full edition verification: 0 mismatches across all supported branches
node_modules/.bin/tsx "$dir/export.ts" > /tmp/fragility-inputs
/tmp/check_fragility < /tmp/fragility-inputs > /tmp/fragility-results 2> /tmp/fragility-summary
cat /tmp/fragility-summary
wc -l /tmp/fragility-inputs /tmp/fragility-results
